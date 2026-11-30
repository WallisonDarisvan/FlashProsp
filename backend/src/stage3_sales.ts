import OpenAI from 'openai';
import { sql, type LeadRecord, type MensagemRecord, type LoteSafraRecord, logActivity } from './db.js';
import { getGovernanceConfig, findRelevantObjections } from './governance.js';
import { sendPresence, sendText, getBase64FromMediaMessage, type MediaBase64Result } from './evolution.js';

let deepseekClient: OpenAI | null = null;

function getDeepSeekClient(): OpenAI {
  if (!deepseekClient) {
    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      throw new Error('DEEPSEEK_API_KEY não configurada no ambiente.');
    }
    deepseekClient = new OpenAI({
      apiKey,
      baseURL: 'https://api.deepseek.com',
    });
  }
  return deepseekClient;
}

// =========================================================================
// SUB-ETAPA 3.1: DISPARO INICIAL CADENCIADO (ANTI-BAN)
// =========================================================================

/**
 * Resolve spintax simples no formato: {Opção 1|Opção 2|Opção 3}
 */
export function resolveSpintax(text: string): string {
  return text.replace(/\{([^{}]+)\}/g, (_, choices: string) => {
    const options = choices.split('|');
    return options[Math.floor(Math.random() * options.length)].trim();
  });
}

/**
 * Gera mensagem de abertura personalizada com spintax combinando dados reais do Maps.
 */
export function buildOutreachMessage(lead: LeadRecord, previewDomain: string): string {
  const cleanName = lead.nome_limpo || lead.nome;
  const rating = Number(lead.rating) ? Number(lead.rating).toFixed(1) : '4.9';
  const reviews = lead.total_avaliacoes || 15;
  const demoUrl = `https://${previewDomain.replace(/\/+$/, '')}/${lead.slug}`;

  // Se o lead usava apenas rede social / linktree
  const webPresenca = lead.tipo_presenca_web;
  const contextoWeb =
    webPresenca === 'rede_social' || webPresenca === 'agregador'
      ? '{Notei que vocês usam bastante o Instagram para atender|Vi que o link principal de vocês é só o Instagram/Linktree}'
      : `{Parabéns pela excelente reputação de ${rating} estrelas no Google Maps|Vi que vocês têm ótimas avaliações (${reviews} comentários) no Google}`;

  const spintaxTemplate = `{Olá|Oi|Tudo bem?}, ${cleanName}! {Aqui é o|Sou o} Wallison da SiteFlash.

${contextoWeb}, {então resolvi preparar um presente exclusivo para valorizar ainda mais o negócio de vocês|aí montei uma demonstração prática de como a presença online de vocês pode ficar ainda mais profissional}:

👉 ${demoUrl}

{Ficou bem rápido, com botão direto pro seu WhatsApp e adaptado para celular.|Dá uma olhada no celular, coloquei os horários, avaliações e serviços certinhos.} {O que achou do visual?|Me diz o que achou quando puder!}`;

  return resolveSpintax(spintaxTemplate);
}

/**
 * Retorna se o horário atual está dentro da janela comercial permitida (09:00 às 18:00, fuso Brasil/DF).
 */
export function isWithinBusinessHours(): boolean {
  const now = new Date();
  // Converte para horário de Brasília (UTC-3)
  const utcHours = now.getUTCHours();
  const brasilHours = (utcHours - 3 + 24) % 24;
  return brasilHours >= 9 && brasilHours < 18;
}

/**
 * Gera um jitter aleatório entre 12 e 22 minutos (em milissegundos).
 */
export function getAntiBanJitterMs(): number {
  const minMinutes = 12;
  const maxMinutes = 22;
  const minutes = minMinutes + Math.random() * (maxMinutes - minMinutes);
  return Math.floor(minutes * 60 * 1000);
}

let outreachTimeout: NodeJS.Timeout | null = null;
let outreachInProgress = false;

/**
 * Sub-etapa 3.1: Disparo Inicial Cadenciado.
 * Executa o disparo do próximo lead do lote de 20 agendado para o dia.
 */
export async function triggerNextScheduledOutreach(): Promise<{
  disparado: boolean;
  leadId?: number;
  telefone?: string;
  motivo?: string;
}> {
  if (!isWithinBusinessHours()) {
    return { disparado: false, motivo: 'Fora da janela comercial de segurança (09h às 18h).' };
  }

  const previewDomain = process.env.PREVIEW_DOMAIN || 'preview.siteflash.pro';

  // Busca o lote de 20 com data_agendada <= CURRENT_DATE que esteja pronto ou em disparo
  const [lote] = await sql<LoteSafraRecord[]>`
    SELECT * FROM lotes_safras
    WHERE status IN ('pronto_para_disparo', 'em_disparo')
      AND data_agendada <= CURRENT_DATE
    ORDER BY data_agendada ASC, id ASC
    LIMIT 1;
  `;

  if (!lote) {
    return { disparado: false, motivo: 'Nenhum lote de safras pronto para disparo agendado para hoje.' };
  }

  // Busca o próximo lead não enviado do lote
  const [lead] = await sql<LeadRecord[]>`
    SELECT * FROM leads
    WHERE lote_id = ${lote.id}
      AND status = 'pronto_para_disparo'
    ORDER BY id ASC
    LIMIT 1;
  `;

  if (!lead) {
    // Todos os 20 do lote foram disparados
    await sql`
      UPDATE lotes_safras
      SET status = 'concluido'
      WHERE id = ${lote.id};
    `;
    return { disparado: false, motivo: `Todos os disparos do Lote #${lote.id} foram concluídos.` };
  }

  // Atualiza status do lote para em_disparo se ainda não estiver
  if (lote.status !== 'em_disparo') {
    await sql`UPDATE lotes_safras SET status = 'em_disparo' WHERE id = ${lote.id};`;
  }

  const messageText = buildOutreachMessage(lead, previewDomain);

  // Simula presença 'composing' antes do envio real
  await sendPresence(lead.telefone, 'composing', 3500).catch(() => undefined);
  await sendText(lead.telefone, messageText, 2000);

  // Registra mensagem e atualiza lead
  await sql`
    INSERT INTO mensagens (lead_id, direcao, conteudo)
    VALUES (${lead.id}, 'outbound', ${messageText});
  `;

  await sql`
    UPDATE leads
    SET
      status = 'enviado',
      ultimo_contato = NOW()
    WHERE id = ${lead.id};
  `;

  await sql`
    UPDATE lotes_safras
    SET disparos_concluidos = disparos_concluidos + 1
    WHERE id = ${lote.id};
  `;

  await logActivity(
    'etapa_3',
    'disparo_outreach',
    `Disparo cadenciado anti-ban enviado para [${lead.nome}] (${lead.telefone}) do Lote #${lote.id}.`
  );

  return {
    disparado: true,
    leadId: lead.id,
    telefone: lead.telefone,
  };
}

// =========================================================================
// SUB-ETAPA 3.2: RECEPÇÃO, ISOLAMENTO E DEBOUNCE (SEM IA)
// =========================================================================

const DEBOUNCE_MS = 8_500; // Entre 7 e 10 segundos configurados

interface BufferEntry {
  timer: NodeJS.Timeout | null;
  texts: string[];
  images: MediaBase64Result[];
}

const leadBuffers = new Map<number, BufferEntry>();
const activeProcessingLeads = new Set<number>();

/**
 * Sub-etapa 3.2: Processa webhook da Evolution API v2 com filtros de segurança e debounce de 7 a 10s.
 */
export async function handleInboundWebhook(payload: Record<string, any>): Promise<{
  ignorado: boolean;
  motivo?: string;
  leadId?: number;
}> {
  const event = payload.event;
  if (event !== 'messages.upsert') {
    return { ignorado: true, motivo: `Evento ignorado: ${event}` };
  }

  const data = payload.data;
  if (!data || !data.key) {
    return { ignorado: true, motivo: 'Payload sem chave de mensagem.' };
  }

  // 1. Ignora mensagens próprias (fromMe)
  if (data.key.fromMe) {
    return { ignorado: true, motivo: 'Mensagem enviada por mim (fromMe).' };
  }

  // 2. Ignora grupos do WhatsApp (@g.us)
  const remoteJid = String(data.key.remoteJid || '');
  if (remoteJid.includes('@g.us') || remoteJid.includes('@broadcast')) {
    return { ignorado: true, motivo: 'Mensagem de grupo ou broadcast ignorada.' };
  }

  // Extrai o telefone celular brasileiro
  const senderNumber = remoteJid.split('@')[0].replace(/\D/g, '');
  if (!senderNumber) {
    return { ignorado: true, motivo: 'Remetente sem número válido.' };
  }

  // 3. Localiza lead ativo no banco de dados
  const [lead] = await sql<LeadRecord[]>`
    SELECT * FROM leads
    WHERE telefone = ${senderNumber}
       OR telefone LIKE ${'%' + senderNumber.slice(-8)}
    ORDER BY id DESC
    LIMIT 1;
  `;

  if (!lead) {
    return { ignorado: true, motivo: `Número ${senderNumber} não pertence a nenhum lead cadastrado.` };
  }

  // Se a IA estiver pausada ou o lead já estiver fechado/descartado, registra apenas a mensagem sem acionar a IA
  if (!lead.ia_ativa || lead.status === 'fechado' || lead.status === 'descartado') {
    const rawText = data.message?.conversation || data.message?.extendedTextMessage?.text || '[Mídia recebida]';
    await sql`
      INSERT INTO mensagens (lead_id, direcao, conteudo)
      VALUES (${lead.id}, 'inbound', ${rawText});
    `;
    return { ignorado: true, motivo: `Lead #${lead.id} com IA inativa ou status final (${lead.status}).` };
  }

  // Extrai texto da mensagem
  const textContent =
    data.message?.conversation ||
    data.message?.extendedTextMessage?.text ||
    data.message?.imageMessage?.caption ||
    '';

  // Extrai mídia se for imagem
  let imageResult: MediaBase64Result | null = null;
  if (data.message?.imageMessage) {
    try {
      imageResult = await getBase64FromMediaMessage(data.key, false);
    } catch (err) {
      console.warn(`[Stage3] Falha ao extrair base64 da imagem para lead #${lead.id}:`, err);
    }
  }

  // Registra no banco de dados
  await sql`
    INSERT INTO mensagens (lead_id, direcao, conteudo, midia_tipo)
    VALUES (
      ${lead.id},
      'inbound',
      ${textContent || (imageResult ? '[Comprovante/Imagem enviada pelo cliente]' : '[Mensagem sem texto]')},
      ${imageResult ? imageResult.mimetype : null}
    );
  `;

  // Atualiza status para em_negociacao se estiver em 'enviado'
  if (lead.status === 'enviado') {
    await sql`
      UPDATE leads
      SET status = 'em_negociacao', ultimo_contato = NOW()
      WHERE id = ${lead.id};
    `;
  } else {
    await sql`
      UPDATE leads
      SET ultimo_contato = NOW()
      WHERE id = ${lead.id};
    `;
  }

  // Aplica debounce de 7 a 10s acumulando mensagens enviadas em sequência
  const existing = leadBuffers.get(lead.id) ?? { timer: null, texts: [], images: [] };
  if (existing.timer) {
    clearTimeout(existing.timer);
  }

  if (textContent.trim()) {
    existing.texts.push(textContent.trim());
  }
  if (imageResult) {
    existing.images.push(imageResult);
  }

  existing.timer = setTimeout(() => {
    existing.timer = null;
    void processInboundTurnWithAI(lead.id);
  }, DEBOUNCE_MS);

  leadBuffers.set(lead.id, existing);

  return { ignorado: false, leadId: lead.id };
}

// =========================================================================
// SUB-ETAPA 3.3 e 3.4: ATENDIMENTO CONSULTIVO, RAG LOCAL, PIX E TRANSBORDO
// =========================================================================

/**
 * Sub-etapa 3.4: Avalia imagem de comprovante via visão multimodal do DeepSeek.
 */
export async function inspectPixReceiptWithVision(
  base64Image: string,
  mimetype: string,
  configPix: { titular: string; chave: string; instituicao: string; valorEsperado: number }
): Promise<{
  ehComprovanteValido: boolean;
  valorIdentificado?: number;
  titularIdentificado?: string;
  bancoIdentificado?: string;
  motivo: string;
}> {
  const client = getDeepSeekClient();

  const formattedUrl = base64Image.startsWith('data:')
    ? base64Image
    : `data:${mimetype};base64,${base64Image}`;

  const completion = await client.chat.completions.create({
    model: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
    messages: [
      {
        role: 'system',
        content: `Você é o Auditor de Pagamentos Pix da SiteFlash.
Sua missão é analisar uma imagem enviada pelo cliente e certificar se é um comprovante Pix autêntico.
PARÂMETROS OFICIAIS ESPERADOS:
- Titular recebedor esperado: ${configPix.titular}
- Valor esperado: R$ ${configPix.valorEsperado.toFixed(2)} ou R$ ${(configPix.valorEsperado / 2).toFixed(2)} (caso de entrada 50%)
- Instituição bancária de destino: ${configPix.instituicao}

RESPONDA EXCLUSIVAMENTE EM JSON VÁLIDO:
{
  "eh_comprovante_valido": true,
  "valor_identificado": 297.00,
  "titular_identificado": "Nome do Titular",
  "banco_identificado": "Nome do Banco",
  "motivo": "Comprovante autêntico correspondente ao valor integral de R$ 297."
}`,
      },
      {
        role: 'user',
        content: [
          { type: 'text', text: 'Analise este anexo enviado pelo cliente e valide se é um comprovante Pix oficial válido:' },
          { type: 'image_url', image_url: { url: formattedUrl } },
        ],
      },
    ],
    temperature: 0.1,
    response_format: { type: 'json_object' },
    thinking: { type: 'disabled' },
  } as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming & { thinking: { type: 'disabled' } });

  const raw = completion.choices[0]?.message?.content || '{}';
  try {
    const parsed = JSON.parse(raw);
    return {
      ehComprovanteValido: Boolean(parsed.eh_comprovante_valido),
      valorIdentificado: Number(parsed.valor_identificado) || undefined,
      titularIdentificado: parsed.titular_identificado,
      bancoIdentificado: parsed.banco_identificado,
      motivo: parsed.motivo || 'Análise de comprovante concluída.',
    };
  } catch {
    return {
      ehComprovanteValido: false,
      motivo: 'Não foi possível confirmar os dados do comprovante Pix automaticamente.',
    };
  }
}

/**
 * Sub-etapa 3.3 e 3.4: Processa a vez de conversa do lead com DeepSeek + RAG + Regras de Governança.
 */
export async function processInboundTurnWithAI(leadId: number): Promise<void> {
  if (activeProcessingLeads.has(leadId)) {
    return;
  }
  activeProcessingLeads.add(leadId);

  try {
    const buffer = leadBuffers.get(leadId);
    const burstTexts = buffer?.texts.splice(0) ?? [];
    const burstImages = buffer?.images.splice(0) ?? [];

    const [lead] = await sql<LeadRecord[]>`
      SELECT * FROM leads WHERE id = ${leadId} LIMIT 1;
    `;

    if (!lead || !lead.ia_ativa || lead.status === 'fechado' || lead.status === 'descartado') {
      return;
    }

    const config = await getGovernanceConfig();

    // 1. Verificação de Gatilhos de Transbordo Humano
    const fullUserText = burstTexts.join(' ').toLowerCase();
    for (const trigger of config.gatilhos_transbordo) {
      if (fullUserText.includes(trigger.toLowerCase().trim())) {
        await sql`
          UPDATE leads
          SET
            status = 'transbordo_humano',
            ia_ativa = FALSE,
            ultimo_contato = NOW()
          WHERE id = ${lead.id};
        `;
        const alertaMsg = `Entendido! Estou transferindo o atendimento agora mesmo para o nosso especialista humano. Ele já vai te responder por aqui!`;
        await sendPresence(lead.telefone, 'composing', 2000).catch(() => undefined);
        await sendText(lead.telefone, alertaMsg, 1500);
        await sql`
          INSERT INTO mensagens (lead_id, direcao, conteudo)
          VALUES (${lead.id}, 'outbound', ${alertaMsg});
        `;
        await logActivity(
          'etapa_3',
          'transbordo_humano',
          `Transbordo acionado para [${lead.nome}] pela palavra '${trigger}'. IA pausada.`
        );
        return;
      }
    }

    // 2. Se houver imagem anexada, testa se é comprovante Pix
    if (burstImages.length > 0) {
      const img = burstImages[0];
      const receiptCheck = await inspectPixReceiptWithVision(img.base64, img.mimetype, {
        titular: config.pix_titular,
        chave: config.pix_chave,
        instituicao: config.pix_instituicao,
        valorEsperado: Number(config.preco_cheio),
      });

      if (receiptCheck.ehComprovanteValido) {
        await sql`
          UPDATE leads
          SET
            status = 'fechado',
            ia_ativa = FALSE,
            ultimo_contato = NOW()
          WHERE id = ${lead.id};
        `;

        const confirmationMsg = `Perfeito, pagamento confirmado com sucesso! 🎉 Já iniciamos a personalização definitiva do seu site com domínio próprio. Em até 24h ele estará 100% no ar!`;
        await sendPresence(lead.telefone, 'composing', 2500).catch(() => undefined);
        await sendText(lead.telefone, confirmationMsg, 1500);

        await sql`
          INSERT INTO mensagens (lead_id, direcao, conteudo)
          VALUES (${lead.id}, 'outbound', ${confirmationMsg});
        `;

        await logActivity(
          'etapa_3',
          'venda_fechada_pix',
          `Venda confirmada via Pix para [${lead.nome}] (R$ ${receiptCheck.valorIdentificado || config.preco_cheio}). IA pausada.`
        );
        return;
      }
    }

    // 3. Busca RAG local na Matriz de Objeções via pgvector
    const queryForRag = fullUserText || 'preco site profissional';
    const ragMatches = await findRelevantObjections(queryForRag, 3);
    const ragContext = ragMatches.length > 0
      ? ragMatches.map((m, i) => `${i + 1}. [${m.categoria}] Gatilho="${m.objecao_gatilho}" -> Diretriz: ${m.diretriz_resposta}`).join('\n')
      : 'Nenhuma objeção similar registrada na matriz.';

    // 4. Histórico recente de mensagens
    const recentMsgs = await sql<MensagemRecord[]>`
      SELECT direcao, conteudo, created_at
      FROM mensagens
      WHERE lead_id = ${lead.id}
      ORDER BY id DESC
      LIMIT 12;
    `;
    const orderedHistory = [...recentMsgs].reverse();

    // 5. Monta Prompt Consultivo com Governança
    const previewDomain = process.env.PREVIEW_DOMAIN || 'preview.siteflash.pro';
    const cleanName = lead.nome_limpo || lead.nome;
    const demoUrl = `https://${previewDomain.replace(/\/+$/, '')}/${lead.slug}`;

    const systemPrompt = `Você é ${config.nome_atendente}, consultor da ${config.nome_marca}. Você está atendendo ${cleanName} no WhatsApp.

REGRAS COMERCIAIS RÍGIDAS (NUNCA QUEBRE):
1. Preço Único: R$ ${config.preco_cheio} (pagamento único sem mensalidade). Inclui personalização completa, domínio próprio por 1 ano e hospedagem de alta velocidade.
2. Renovação anual opcional: R$ ${config.valor_renovacao_anual}/ano.
3. Regra de flexibilidade: ${config.regra_flexibilidade}.
4. Dados do Pix oficial: Chave ${config.pix_chave} | Titular: ${config.pix_titular} (${config.pix_instituicao}).
5. Validação de Abertura: Antes de falar em preços, pergunte se o cliente conseguiu abrir o link demonstrativo (${demoUrl}) no celular para ver como ficou.

TRAVAS NEGATIVAS:
${config.travas_negativas.map((t: string) => `- ${t}`).join('\n')}

ESTILO DE CONVERSA (WHATSAPP REAL):
- Mensagens curtas de 2 a 4 linhas no máximo.
- Tom consultivo, cordial, simpático e objetivo. Não seja insistente nem use textões.

RAG - MATRIZ DE OBJEÇÕES RELEVANTES:
${ragContext}

INSTRUÇÃO ADICIONAL DE GOVERNANÇA:
${config.prompt_atendente_vendas}

RESPONDA EXCLUSIVAMENTE EM JSON VÁLIDO:
{
  "reply": "sua resposta em texto de WhatsApp",
  "status_action": "none"
}
Valores permitidos para "status_action": "none", "fechado", "descartado".`;

    const chatMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
    ];

    for (const msg of orderedHistory) {
      chatMessages.push({
        role: msg.direcao === 'outbound' ? 'assistant' : 'user',
        content: msg.conteudo,
      });
    }

    if (burstTexts.length > 0) {
      chatMessages.push({ role: 'user', content: burstTexts.join('\n') });
    }

    const client = getDeepSeekClient();
    const completion = await client.chat.completions.create({
      model: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
      messages: chatMessages,
      temperature: 0.35,
      max_tokens: 380,
      response_format: { type: 'json_object' },
      thinking: { type: 'disabled' },
    } as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming & { thinking: { type: 'disabled' } });

    const raw = completion.choices[0]?.message?.content || '{}';
    let replyText = 'Oi! Vi sua mensagem. Conseguiu dar uma olhadinha no link do seu site?';
    let statusAction: 'none' | 'fechado' | 'descartado' = 'none';

    try {
      const parsed = JSON.parse(raw);
      if (parsed.reply) replyText = parsed.reply;
      if (parsed.status_action === 'fechado' || parsed.status_action === 'descartado') {
        statusAction = parsed.status_action;
      }
    } catch {
      replyText = raw.replace(/```json|```/gi, '').trim() || replyText;
    }

    // Envia resposta no WhatsApp
    await sendPresence(lead.telefone, 'composing', 2000).catch(() => undefined);
    await sendText(lead.telefone, replyText, 1500);

    // Registra envio
    await sql`
      INSERT INTO mensagens (lead_id, direcao, conteudo)
      VALUES (${lead.id}, 'outbound', ${replyText});
    `;

    if (statusAction === 'fechado') {
      await sql`
        UPDATE leads
        SET status = 'fechado', ia_ativa = FALSE, ultimo_contato = NOW()
        WHERE id = ${lead.id};
      `;
    } else if (statusAction === 'descartado') {
      await sql`
        UPDATE leads
        SET status = 'descartado', ia_ativa = FALSE, ultimo_contato = NOW()
        WHERE id = ${lead.id};
      `;
    } else {
      await sql`
        UPDATE leads
        SET ultimo_contato = NOW()
        WHERE id = ${lead.id};
      `;
    }
  } catch (err) {
    console.error(`[Stage3] Erro no processamento do lead #${leadId}:`, err);
  } finally {
    activeProcessingLeads.delete(leadId);
  }
}

/**
 * Sub-etapa 3.3: Follow-up leve e único após 24 horas de inatividade.
 * Para leads que receberam o primeiro contato ou responderam, mas esfriaram há mais de 24h.
 * Garante trava estrita de followup_count < 1 (não repete).
 */
export async function run24hFollowUpWorker(): Promise<{
  processados: number;
  followupsEnviados: number;
}> {
  if (!isWithinBusinessHours()) {
    return { processados: 0, followupsEnviados: 0 };
  }

  // Leads com status 'enviado' ou 'em_negociacao', sem contato há mais de 24h e sem follow-up anterior
  const leads = await sql<LeadRecord[]>`
    SELECT * FROM leads
    WHERE status IN ('enviado', 'em_negociacao')
      AND ia_ativa = TRUE
      AND followup_count = 0
      AND ultimo_contato < NOW() - INTERVAL '24 hours'
    ORDER BY ultimo_contato ASC
    LIMIT 10;
  `;

  let enviados = 0;

  for (const lead of leads) {
    const cleanName = lead.nome_limpo || lead.nome;
    const followUpText = resolveSpintax(
      `{Oi|Olá}, ${cleanName}! {Passando só pra saber se conseguiu ver o site demonstrativo que preparei pra vocês|Tudo bem por aí? Conseguiu abrir o link do seu site no celular}? {Se quiser que eu altere alguma cor ou serviço, só me avisar por aqui|Ficou alguma dúvida sobre como funciona}?`
    );

    try {
      await sendPresence(lead.telefone, 'composing', 2000).catch(() => undefined);
      await sendText(lead.telefone, followUpText, 1500);

      await sql`
        INSERT INTO mensagens (lead_id, direcao, conteudo)
        VALUES (${lead.id}, 'outbound', ${followUpText});
      `;

      await sql`
        UPDATE leads
        SET
          status = 'followup_enviado',
          followup_count = followup_count + 1,
          followup_em = NOW(),
          ultimo_contato = NOW()
        WHERE id = ${lead.id};
      `;

      enviados++;
    } catch (err) {
      console.warn(`[Stage3] Falha no follow-up 24h para lead #${lead.id}:`, err);
    }
  }

  if (enviados > 0) {
    await logActivity(
      'etapa_3',
      'followup_24h',
      `Follow-up único de 24h disparado para ${enviados} leads inativos.`
    );
  }

  return { processados: leads.length, followupsEnviados: enviados };
}
