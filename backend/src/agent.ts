import OpenAI from 'openai';
import { sql, toPgVector, type LeadRecord, type MensagemRecord } from './db.js';
import { generateEmbedding } from './embeddings.js';
import { sendPresence, sendText, type MediaBase64Result } from './evolution.js';

const DEBOUNCE_MS = 7_000;

interface PendingBuffer {
  timer: NodeJS.Timeout | null;
  images: MediaBase64Result[];
  texts: string[];
}

interface KnowledgeMatch {
  categoria: string;
  conteudo: string;
  similarity: number;
}

interface AgentJsonResponse {
  reply: string;
  status_action?: 'none' | 'fechado' | 'descartado';
}

const pendingBuffers = new Map<number, PendingBuffer>();
const inFlightLeads = new Set<number>();
const reprocessAfterFlight = new Set<number>();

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

/**
 * Busca os 3 trechos mais relevantes na knowledge_base via similaridade de cosseno.
 */
async function retrieveRagContext(queryText: string): Promise<KnowledgeMatch[]> {
  try {
    const embedding = await generateEmbedding(queryText);
    const vectorLiteral = toPgVector(embedding);
    const rows = await sql<KnowledgeMatch[]>`
      SELECT
        categoria,
        conteudo,
        1 - (embedding <=> ${vectorLiteral}::vector) AS similarity
      FROM knowledge_base
      WHERE embedding IS NOT NULL
      ORDER BY embedding <=> ${vectorLiteral}::vector
      LIMIT 3;
    `;
    return rows;
  } catch (err) {
    console.warn('[Agent] Falha ao consultar RAG no pgvector (seguindo sem contexto extra):', err);
    return [];
  }
}

function buildSystemPrompt(lead: LeadRecord, ragMatches: KnowledgeMatch[]): string {
  const previewDomain = process.env.PREVIEW_DOMAIN || 'preview.siteflash.com.br';
  const pixKey = process.env.PIX_KEY || 'CHAVE_PIX_NAO_CONFIGURADA';
  const pixOwner = process.env.PIX_OWNER || 'Wallison - SiteFlash';
  const demoUrl = `https://${previewDomain}/${lead.slug}`;

  const ragSection =
    ragMatches.length > 0
      ? ragMatches
          .map(
            (m, i) =>
              `${i + 1}. [${m.categoria}] (relevância ${Number(m.similarity).toFixed(2)}): ${m.conteudo}`
          )
          .join('\n')
      : 'Nenhum trecho adicional recuperado.';

  return `Você é Wallison, criador de sites da SiteFlash. Você atende donos de negócios locais no WhatsApp de forma humana, direta, educada e consultiva.

REGRAS DE ESTILO (OBRIGATÓRIO):
- Escreva mensagens curtas (2 a 4 linhas no máximo), naturais como WhatsApp real.
- Nunca use listas grandes, bullet points longos, jargões corporativos ou tom robótico.
- Trate o cliente pelo nome ou pelo nome da empresa de forma cordial.

DADOS DO LEAD ATUAL:
- Empresa: ${lead.nome}
- Nicho: ${lead.niche}
- Cidade: ${lead.cidade ?? 'Local'}
- Nota no Google: ${lead.rating ?? 'N/A'} (${lead.total_avaliacoes ?? 0} avaliações)
- Link demonstrativo exclusivo: ${demoUrl}
- Status atual no funil: ${lead.status}

OFERTA E REGRAS COMERCIAIS INEGOCIÁVEIS:
1. Valor único: R$ 297 pagamento único. Inclui criação completa personalizada com fotos e serviços reais, domínio .com.br por 1 ano, hospedagem de alta velocidade e botão direto para o WhatsApp.
2. Renovação opcional após 1 ano: R$ 147/ano (não há mensalidade).
3. Negociação firme: NUNCA dê desconto abaixo de R$ 297. Se o cliente pedir desconto, justifique com educação que sites desse nível custam R$ 800+ no mercado e que R$ 297 já é valor subsidiado para comércio local.
4. Parcelamento de último caso: APENAS se o cliente insistir muito no orçamento, ofereça 50% de entrada no Pix (R$ 148,50) para iniciar e 50% (R$ 148,50) na entrega final com as fotos reais.
5. Fechamento: Quando o cliente demonstrar intenção de fechar/ativar, envie os dados do Pix:
   - Chave Pix: ${pixKey}
   - Titular: ${pixOwner}
   E peça o comprovante + 3 a 5 fotos do local/serviços para personalizar.
6. Validação de comprovante Pix (visão): Se o cliente enviar uma imagem e ela for claramente um comprovante Pix válido (transferência/pagamento compatível com R$ 297,00 ou R$ 148,50 para o recebedor/operação), agradeça, confirme que a personalização será iniciada e entregue em até 24h, e retorne status_action = "fechado". Se a imagem for foto do estabelecimento/serviço (não comprovante), elogie e continue o atendimento normal (status_action = "none").
7. Opt-out: Se o cliente pedir explicitamente para não receber mais mensagens ou demonstrar incômodo definitivo, encerre cordialmente pedindo desculpas pelo incômodo e retorne status_action = "descartado".

BASE DE CONHECIMENTO (OBJEÇÕES E RESPOSTAS):
${ragSection}

FORMATO DE RESPOSTA (JSON ESTRITO):
Responda exclusivamente em JSON válido neste formato:
{
  "reply": "Sua mensagem curta para enviar no WhatsApp",
  "status_action": "none"
}
Valores permitidos para "status_action": "none", "fechado", "descartado".`;
}

function parseAgentOutput(rawContent: string | null | undefined): AgentJsonResponse {
  const fallback: AgentJsonResponse = {
    reply:
      'Recebi sua mensagem! Só um instante que já te respondo por aqui com os detalhes do seu site.',
    status_action: 'none',
  };

  if (!rawContent) return fallback;
  const trimmed = rawContent.trim();

  try {
    const parsed = JSON.parse(trimmed) as Partial<AgentJsonResponse>;
    if (typeof parsed.reply === 'string' && parsed.reply.trim().length > 0) {
      const action =
        parsed.status_action === 'fechado' || parsed.status_action === 'descartado'
          ? parsed.status_action
          : 'none';
      return { reply: parsed.reply.trim(), status_action: action };
    }
  } catch {
    // Fallback caso o modelo responda texto puro fora do JSON
    return {
      reply: trimmed.replace(/```json|```/gi, '').trim() || fallback.reply,
      status_action: 'none',
    };
  }

  return fallback;
}

async function processLeadTurn(leadId: number): Promise<void> {
  if (inFlightLeads.has(leadId)) {
    reprocessAfterFlight.add(leadId);
    return;
  }

  inFlightLeads.add(leadId);

  try {
    const buffer = pendingBuffers.get(leadId);
    const imagesToSend = buffer?.images.splice(0) ?? [];
    const burstTexts = buffer?.texts.splice(0) ?? [];

    const [lead] = await sql<LeadRecord[]>`
      SELECT * FROM leads WHERE id = ${leadId} LIMIT 1;
    `;
    if (!lead || lead.status === 'descartado') {
      return;
    }

    const recentMessages = await sql<MensagemRecord[]>`
      SELECT id, lead_id, direcao, conteudo, created_at
      FROM mensagens
      WHERE lead_id = ${leadId}
      ORDER BY created_at DESC, id DESC
      LIMIT 16;
    `;
    const orderedHistory = [...recentMessages].reverse();

    const queryForRag =
      burstTexts.join(' ').trim() ||
      orderedHistory
        .filter((m) => m.direcao === 'inbound')
        .slice(-2)
        .map((m) => m.conteudo)
        .join(' ') ||
      'site profissional preco';

    const ragMatches = await retrieveRagContext(queryForRag);
    const systemPrompt = buildSystemPrompt(lead, ragMatches);

    const chatMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
    ];

    // Monta histórico textual recente deixando a última entrada para anexar eventuais imagens
    const historyWithoutLast =
      imagesToSend.length > 0 &&
      orderedHistory.length > 0 &&
      orderedHistory[orderedHistory.length - 1].direcao === 'inbound'
        ? orderedHistory.slice(0, -1)
        : orderedHistory;

    for (const msg of historyWithoutLast) {
      chatMessages.push({
        role: msg.direcao === 'outbound' ? 'assistant' : 'user',
        content: msg.conteudo,
      });
    }

    if (imagesToSend.length > 0) {
      const lastInbound =
        orderedHistory.length > 0 && orderedHistory[orderedHistory.length - 1].direcao === 'inbound'
          ? orderedHistory[orderedHistory.length - 1].conteudo
          : burstTexts.join('\n') || 'O cliente enviou uma imagem.';

      const multimodalParts: OpenAI.Chat.ChatCompletionContentPart[] = [
        { type: 'text', text: lastInbound },
        ...imagesToSend.map((img) => ({
          type: 'image_url' as const,
          image_url: {
            url: img.base64.startsWith('data:')
              ? img.base64
              : `data:${img.mimetype};base64,${img.base64}`,
          },
        })),
      ];

      chatMessages.push({
        role: 'user',
        content: multimodalParts,
      });
    }

    const client = getDeepSeekClient();
    const model = process.env.DEEPSEEK_MODEL || 'deepseek-flash';

    const completion = await client.chat.completions.create({
      model,
      messages: chatMessages,
      temperature: 0.4,
      max_tokens: 450,
      response_format: { type: 'json_object' },
      // DeepSeek API: desabilita thinking mode na raiz do payload JSON
      thinking: { type: 'disabled' },
    } as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming & {
      thinking: { type: 'disabled' };
    });

    const rawText = completion.choices[0]?.message?.content;
    const result = parseAgentOutput(rawText);

    await sendPresence(lead.telefone, 'composing', 1500).catch(() => undefined);
    await sendText(lead.telefone, result.reply, 1200);

    await sql`
      INSERT INTO mensagens (lead_id, direcao, conteudo)
      VALUES (${lead.id}, 'outbound', ${result.reply});
    `;

    if (result.status_action === 'fechado' || result.status_action === 'descartado') {
      await sql`
        UPDATE leads
        SET status = ${result.status_action}, ultimo_contato = NOW()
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
    console.error(`[Agent] Erro ao processar lead ${leadId}:`, err);
  } finally {
    inFlightLeads.delete(leadId);

    if (reprocessAfterFlight.has(leadId)) {
      reprocessAfterFlight.delete(leadId);
      scheduleLeadProcessing(leadId);
    }
  }
}

function scheduleLeadProcessing(leadId: number): void {
  const existing = pendingBuffers.get(leadId);
  if (existing?.timer) {
    clearTimeout(existing.timer);
  }

  const buffer = existing ?? { timer: null, images: [], texts: [] };
  buffer.timer = setTimeout(() => {
    buffer.timer = null;
    void processLeadTurn(leadId);
  }, DEBOUNCE_MS);

  pendingBuffers.set(leadId, buffer);
}

/**
 * Registra a mensagem recebida no banco e aplica debounce de 7 segundos antes de acionar o agente.
 */
export async function enqueueInboundMessage(
  lead: LeadRecord,
  textContent: string,
  imageMedia?: MediaBase64Result | null
): Promise<void> {
  const storedContent = textContent.trim() || (imageMedia ? '[Imagem enviada pelo cliente]' : '');
  if (!storedContent && !imageMedia) {
    return;
  }

  await sql`
    INSERT INTO mensagens (lead_id, direcao, conteudo)
    VALUES (${lead.id}, 'inbound', ${storedContent});
  `;

  await sql`
    UPDATE leads
    SET
      status = CASE WHEN status IN ('novo', 'enviado') THEN 'em_negociacao' ELSE status END,
      ultimo_contato = NOW()
    WHERE id = ${lead.id};
  `;

  const existing = pendingBuffers.get(lead.id) ?? { timer: null, images: [], texts: [] };
  if (storedContent) {
    existing.texts.push(storedContent);
  }
  if (imageMedia) {
    existing.images.push(imageMedia);
  }
  pendingBuffers.set(lead.id, existing);

  scheduleLeadProcessing(lead.id);
}
