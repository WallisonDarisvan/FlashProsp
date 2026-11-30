import OpenAI from 'openai';
import { sql, type LeadRecord, type LoteSafraRecord, type SitePayload, logActivity } from './db.js';
import { getGovernanceConfig } from './governance.js';
import { normalizeNicheKey } from './places.js';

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

// Variações de accent color sutil por arquétipo para diferenciar concorrentes
const ACCENT_COLORS: Record<string, string[]> = {
  barbearia: ['#d4a359', '#e0a96d', '#c59b27', '#b8860b', '#cd7f32'],
  estetica: ['#ec4899', '#f43f5e', '#d946ef', '#fb7185', '#db2777'],
  oficina: ['#eab308', '#f59e0b', '#3b82f6', '#0284c7', '#0ea5e9'],
  clinica: ['#0d9488', '#06b6d4', '#10b981', '#14b8a6', '#2dd4bf'],
  restaurante: ['#f97316', '#ef4444', '#ea580c', '#dc2626', '#e11d48'],
  default: ['#6366f1', '#8b5cf6', '#3b82f6', '#10b981', '#f59e0b'],
};

function getRandomAccentColor(templateId: string): string {
  const list = ACCENT_COLORS[templateId] || ACCENT_COLORS.default;
  return list[Math.floor(Math.random() * list.length)];
}

/**
 * Sub-etapa 2.1: Enriquecimento e preenchimento de JSON estruturado via DeepSeek.
 */
export async function generateSiteJsonForLead(lead: LeadRecord): Promise<SitePayload> {
  const config = await getGovernanceConfig();
  const client = getDeepSeekClient();

  const templateArchetype = normalizeNicheKey(lead.niche);
  const validTemplate = (['barbearia', 'estetica', 'oficina', 'clinica', 'restaurante'].includes(templateArchetype)
    ? templateArchetype
    : 'default') as SitePayload['template_id'];

  const accentColor = getRandomAccentColor(validTemplate);
  const cleanName = lead.nome_limpo || lead.nome;
  const rating = Number(lead.rating) ? Number(lead.rating).toFixed(1) : '4.9';
  const reviews = lead.total_avaliacoes || 12;

  const promptCopy = config.prompt_copy_site || 'Crie copy persuasiva e autêntica destacando a nota real no Google e serviços do ramo.';

  const completion = await client.chat.completions.create({
    model: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
    messages: [
      {
        role: 'system',
        content: `Você é o Copywriter e Designer da plataforma SiteFlash especializado em conversão local.
Sua tarefa é gerar o conteúdo em JSON estruturado para o site demonstrativo de alta conversão do estabelecimento.

DADOS REAIS DO ESTABELECIMENTO:
- Nome Comercial Limpo: ${cleanName}
- Nicho / Sub-nicho: ${lead.sub_nicho || lead.niche}
- Cidade: ${lead.cidade || 'Local'}
- Avaliação Google Maps: ${rating} estrelas com ${reviews} avaliações reais.
- Arquétipo de Template: ${validTemplate}

DIRETRIZES DE COPY:
- Headline: Chamativa, direta e mencionando o nome do negócio e a cidade (ex: "${cleanName}: O corte impecável e sem espera que você procura em ${lead.cidade || 'sua região'}").
- Subheadline: Curta (1 a 2 linhas), destacando a reputação de ${rating} estrelas no Google e atendimento pontual.
- Sobre nós: 1 parágrafo curto, acolhedor e profissional (40 a 60 palavras).
- Serviços: exatamente 4 a 6 serviços típicos do ramo com título, breve descrição objetiva e etiqueta de destaque (ex: 'Mais pedido', 'Destaque', 'Especial').
- FAQ: exatamente 3 perguntas e respostas frequentes práticas sobre agendamento, formas de pagamento e localização.
- Instrução adicional: ${promptCopy}

RESPONDA EXCLUSIVAMENTE EM JSON VÁLIDO NO FORMATO:
{
  "headline": "...",
  "subheadline": "...",
  "sobre_nos": "...",
  "servicos": [
    { "title": "...", "description": "...", "highlight": "Mais pedido" }
  ],
  "faq": [
    { "pergunta": "...", "resposta": "..." }
  ]
}`,
      },
      {
        role: 'user',
        content: `Gere o payload JSON completo para o site de ${cleanName}.`,
      },
    ],
    temperature: 0.4,
    response_format: { type: 'json_object' },
    thinking: { type: 'disabled' },
  } as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming & { thinking: { type: 'disabled' } });

  const raw = completion.choices[0]?.message?.content || '{}';
  try {
    const parsed = JSON.parse(raw);

    const payload: SitePayload = {
      template_id: validTemplate,
      accent_color: accentColor,
      headline: parsed.headline || `${cleanName} — Atendimento de Excelência`,
      subheadline:
        parsed.subheadline ||
        `Referência com nota ${rating} no Google. Agende seu horário direto no WhatsApp com facilidade e conforto.`,
      sobre_nos:
        parsed.sobre_nos ||
        `Na ${cleanName}, unimos qualidade, pontualidade e dedicação para entregar a melhor experiência aos nossos clientes em ${lead.cidade || 'nossa região'}.`,
      servicos: Array.isArray(parsed.servicos) && parsed.servicos.length >= 4
        ? parsed.servicos.slice(0, 6)
        : [
            { title: 'Atendimento Personalizado', description: 'Cuidado em cada detalhe focado nas suas preferências.', highlight: 'Destaque' },
            { title: 'Serviço Express', description: 'Agilidade sem abrir mão do acabamento perfeito.', highlight: 'Popular' },
            { title: 'Pacote Completo', description: 'A melhor experiência com excelente custo-benefício.', highlight: 'Recomendado' },
            { title: 'Horário Especial', description: 'Agendamento prévio com confirmação imediata via WhatsApp.' },
          ],
      faq: Array.isArray(parsed.faq) && parsed.faq.length >= 3
        ? parsed.faq.slice(0, 3)
        : [
            { pergunta: 'Como posso agendar um horário?', resposta: 'Basta clicar no botão do WhatsApp nesta página e combinamos seu horário em instantes.' },
            { pergunta: 'Quais as formas de pagamento aceitas?', resposta: 'Aceitamos Pix, cartões de crédito/débito e dinheiro.' },
            { pergunta: 'Onde vocês estão localizados?', resposta: `Estamos localizados em ${lead.endereco || lead.cidade || 'localização central com fácil acesso'}.` },
          ],
    };

    return payload;
  } catch (err) {
    console.error(`[Stage2] Erro no parsing do JSON de site para lead ${lead.id}:`, err);
    return {
      template_id: validTemplate,
      accent_color: accentColor,
      headline: `${cleanName} — Qualidade & Atendimento`,
      subheadline: `Nota ${rating} no Google (${reviews} avaliações). Agende seu horário direto no WhatsApp.`,
      sobre_nos: `Conheça nossos serviços em ${lead.cidade || 'região central'} e viva uma experiência diferenciada.`,
      servicos: [
        { title: 'Atendimento VIP', description: 'Dedicação total às suas necessidades.', highlight: 'Mais pedido' },
        { title: 'Serviço Completo', description: 'Profissionais experientes e produtos de primeira linha.' },
        { title: 'Agendamento Fácil', description: 'Sem burocracia, direto pelo WhatsApp.', highlight: 'Rápido' },
        { title: 'Garantia de Satisfação', description: 'Seu visual ou serviço garantido com o mais alto padrão.' },
      ],
      faq: [
        { pergunta: 'Como faço para agendar?', resposta: 'Clique no botão do WhatsApp e envie sua mensagem.' },
        { pergunta: 'Qual o horário de funcionamento?', resposta: 'Atendemos em horário comercial de segunda a sábado.' },
        { pergunta: 'Aceitam Pix?', resposta: 'Sim, aceitamos Pix e cartões.' },
      ],
    };
  }
}

/**
 * Sub-etapa 2.1 e 2.2: Processa em lote a geração de sites para os 20 leads do lote.
 */
export async function enrichLoteSites(loteId: number): Promise<{
  loteId: number;
  processados: number;
  sucesso: number;
}> {
  const [lote] = await sql<LoteSafraRecord[]>`
    SELECT * FROM lotes_safras WHERE id = ${loteId} LIMIT 1;
  `;

  if (!lote) {
    throw new Error(`Lote #${loteId} não encontrado.`);
  }

  await sql`
    UPDATE lotes_safras SET status = 'processando_sites' WHERE id = ${loteId};
  `;

  const leads = await sql<LeadRecord[]>`
    SELECT * FROM leads WHERE lote_id = ${loteId} ORDER BY id ASC;
  `;

  let sucesso = 0;

  for (const lead of leads) {
    try {
      const sitePayload = await generateSiteJsonForLead(lead);

      await sql`
        UPDATE leads
        SET
          site_payload = ${sql.json(sitePayload as any)},
          status = 'site_gerado',
          healthcheck_status = 'pendente'
        WHERE id = ${lead.id};
      `;
      sucesso++;
    } catch (err) {
      console.error(`[Stage2] Erro ao enriquecer lead #${lead.id}:`, err);
    }
  }

  await logActivity(
    'etapa_2',
    'enriquecimento_sites_lote',
    `Lote #${loteId} (${lote.codigo}): ${sucesso}/${leads.length} sites gerados com JSON estruturado e ativos visuais.`
  );

  return { loteId, processados: leads.length, sucesso };
}

export interface HealthcheckLeadResult {
  leadId: number;
  slug: string;
  url: string;
  statusHttp: number;
  nomeOk: boolean;
  whatsappOk: boolean;
  aprovado: boolean;
  motivo?: string;
}

/**
 * Sub-etapa 2.3: Publicação na Borda e Validação Automática (Healthcheck).
 * Testa os 20 links gerados do lote na borda (Cloudflare Pages / Preview):
 * - Status HTTP 200
 * - Renderização correta do nome comercial
 * - Presença do link válido do WhatsApp
 * Somente quando os 20 links passarem o lote muda para 'pronto_para_disparo'.
 */
export async function validateLoteHealthcheck(
  loteId: number,
  previewBaseUrl?: string
): Promise<{
  loteId: number;
  totalTestados: number;
  aprovados: number;
  loteLiberado: boolean;
  resultados: HealthcheckLeadResult[];
}> {
  const baseUrl = (previewBaseUrl || process.env.PREVIEW_DOMAIN || 'https://preview.siteflash.pro').replace(/\/+$/, '');
  const finalBaseUrl = baseUrl.startsWith('http') ? baseUrl : `https://${baseUrl}`;

  const leads = await sql<LeadRecord[]>`
    SELECT * FROM leads WHERE lote_id = ${loteId} ORDER BY id ASC;
  `;

  if (leads.length === 0) {
    throw new Error(`Lote #${loteId} não possui leads.`);
  }

  const resultados: HealthcheckLeadResult[] = [];
  let aprovadosCount = 0;

  for (const lead of leads) {
    const url = `${finalBaseUrl}/${lead.slug}`;
    let statusHttp = 0;
    let nomeOk = false;
    let whatsappOk = false;
    let aprovado = false;
    let motivo = '';

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': 'SiteFlash-Healthcheck-Worker/2.0',
          Accept: 'text/html,application/xhtml+xml',
        },
        signal: AbortSignal.timeout(12_000),
      });

      statusHttp = response.status;

      if (response.ok) {
        const html = await response.text();
        const cleanName = lead.nome_limpo || lead.nome;
        // Verifica se o nome aparece no documento
        nomeOk = html.toLowerCase().includes(cleanName.toLowerCase().slice(0, 15));
        // Verifica se o telefone ou wa.me está presente
        whatsappOk = html.includes('wa.me') || html.includes(lead.telefone);

        if (nomeOk && whatsappOk) {
          aprovado = true;
          aprovadosCount++;
        } else {
          motivo = `HTML incompleto: nomeOk=${nomeOk}, whatsappOk=${whatsappOk}`;
        }
      } else {
        motivo = `Status HTTP ${statusHttp} retornado.`;
      }
    } catch (err: any) {
      statusHttp = 500;
      motivo = `Erro na requisição: ${err.message || String(err)}`;
    }

    const leadResult: HealthcheckLeadResult = {
      leadId: lead.id,
      slug: lead.slug,
      url,
      statusHttp,
      nomeOk,
      whatsappOk,
      aprovado,
      motivo: motivo || undefined,
    };
    resultados.push(leadResult);

    await sql`
      UPDATE leads
      SET
        healthcheck_status = ${aprovado ? 'valido' : 'falha'},
        healthcheck_detalhes = ${sql.json(leadResult as any)},
        status = ${aprovado ? 'pronto_para_disparo' : lead.status}
      WHERE id = ${lead.id};
    `;
  }

  // O lote só é liberado se todos os 20 passarem no teste
  const todosAprovados = aprovadosCount === leads.length && leads.length === 20;

  if (todosAprovados) {
    await sql`
      UPDATE lotes_safras
      SET
        status = 'pronto_para_disparo',
        healthcheck_ok = TRUE
      WHERE id = ${loteId};
    `;
  }

  await logActivity(
    'etapa_2',
    'healthcheck_lote',
    `Healthcheck do Lote #${loteId}: ${aprovadosCount}/${leads.length} links 100% validados. Lote liberado: ${todosAprovados}.`
  );

  return {
    loteId,
    totalTestados: leads.length,
    aprovados: aprovadosCount,
    loteLiberado: todosAprovados,
    resultados,
  };
}
