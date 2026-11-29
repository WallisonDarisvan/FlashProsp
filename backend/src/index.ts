import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import cron from 'node-cron';
import { initDatabase, sql, type CampanhaRecord, type LeadRecord } from './db.js';
import { warmupEmbeddings } from './embeddings.js';
import { seedKnowledgeBase } from './seed.js';
import { prospectPlaces } from './places.js';
import { getBase64FromMediaMessage, sendPresence, sendText } from './evolution.js';
import { enqueueInboundMessage } from './agent.js';

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const MAX_DAILY_OUTREACH = Number(process.env.MAX_DAILY_OUTREACH || 28);
const PREVIEW_DOMAIN = process.env.PREVIEW_DOMAIN || 'preview.siteflash.com.br';
const ADMIN_API_KEY = process.env.ADMIN_API_KEY || '';

let isOutreachRunning = false;

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

/**
 * Monta mensagem inicial com spintax citando empresa, nota no Google e link demonstrativo.
 */
function buildOutreachMessage(lead: LeadRecord): string {
  const saudacoes = [
    'Olá, tudo bem?',
    'Oi! Tudo bem por aí?',
    'Boa tarde/bom dia, tudo certo?',
    'Olá! Tudo bem com você?',
  ];
  const aberturas = [
    `Aqui é o Wallison da SiteFlash.`,
    `Me chamo Wallison, sou criador de sites na SiteFlash.`,
    `Aqui é o Wallison, trabalho com criação de sites para negócios locais na SiteFlash.`,
  ];
  const ganchos = [
    `Encontrei a *${lead.nome}* no Google com nota *${lead.rating}⭐* (${lead.total_avaliacoes} avaliações), mas vi que vocês ainda não têm um site próprio no perfil.`,
    `Vi que a *${lead.nome}* está super bem avaliada no Google (*${lead.rating}⭐* com ${lead.total_avaliacoes} avaliações), porém ainda sem um site oficial vinculado.`,
    `Notei a ótima reputação da *${lead.nome}* no Google (*${lead.rating}⭐*), mas percebi que o perfil ainda está sem um site para captar clientes direto no WhatsApp.`,
  ];
  const ctas = [
    `Como vocês já têm ótima procura, montei um modelo demonstrativo exclusivo no ar para vocês visualizarem sem compromisso:\nhttps://${PREVIEW_DOMAIN}/${lead.slug}\n\nSe quiser ver como podemos ativar no domínio oficial de vocês, me dá um oi por aqui!`,
    `Tomei a liberdade de criar uma prévia exclusiva no ar para a *${lead.nome}* dar uma olhada sem compromisso:\nhttps://${PREVIEW_DOMAIN}/${lead.slug}\n\nO que achou do visual? Se curtir, te explico como colocamos no ar em 24h.`,
  ];

  return `${pickRandom(saudacoes)} ${pickRandom(aberturas)}\n\n${pickRandom(ganchos)}\n\n${pickRandom(ctas)}`;
}

/**
 * Executa 1 disparo seguro respeitando trava diária anti-ban e jitter interno (0-180s).
 */
async function runSafeOutreachCycle(): Promise<void> {
  if (isOutreachRunning) {
    console.log('[Outreach] Ciclo anterior ainda em execução. Pulando tick.');
    return;
  }

  isOutreachRunning = true;

  try {
    // Jitter aleatório entre 0 e 180 segundos para humanizar os intervalos
    const jitterMs = Math.floor(Math.random() * 180_000);
    console.log(`[Outreach] Jitter iniciado: aguardando ${Math.round(jitterMs / 1000)}s...`);
    await new Promise((resolve) => setTimeout(resolve, jitterMs));

    // Trava anti-ban considerando o dia corrente em America/Sao_Paulo
    const [{ total_hoje }] = await sql<{ total_hoje: number }[]>`
      SELECT COUNT(*)::int AS total_hoje
      FROM leads
      WHERE status != 'novo'
        AND ultimo_contato >= date_trunc('day', NOW() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo';
    `;

    if (total_hoje >= MAX_DAILY_OUTREACH) {
      console.log(
        `[Outreach] Trava anti-ban atingida (${total_hoje}/${MAX_DAILY_OUTREACH} disparos hoje). Abortando.`
      );
      return;
    }

    const [lead] = await sql<LeadRecord[]>`
      SELECT *
      FROM leads
      WHERE status = 'novo'
      ORDER BY rating DESC NULLS LAST, total_avaliacoes DESC NULLS LAST, id ASC
      LIMIT 1;
    `;

    if (!lead) {
      console.log('[Outreach] Nenhum lead com status "novo" disponível na fila.');
      return;
    }

    const message = buildOutreachMessage(lead);

    await sendPresence(lead.telefone, 'composing', 1800).catch(() => undefined);
    await sendText(lead.telefone, message, 2000);

    await sql`
      INSERT INTO mensagens (lead_id, direcao, conteudo)
      VALUES (${lead.id}, 'outbound', ${message});
    `;

    await sql`
      UPDATE leads
      SET status = 'enviado', ultimo_contato = NOW()
      WHERE id = ${lead.id};
    `;

    console.log(
      `[Outreach] Enviado para ${lead.nome} (${lead.telefone}) — ${total_hoje + 1}/${MAX_DAILY_OUTREACH} hoje.`
    );
  } catch (err) {
    console.error('[Outreach] Erro durante ciclo de disparo:', err);
  } finally {
    isOutreachRunning = false;
  }
}

/**
 * Executa campanhas ativas configuradas em config_campanhas.
 */
async function runScheduledCampaigns(): Promise<void> {
  try {
    const campaigns = await sql<CampanhaRecord[]>`
      SELECT * FROM config_campanhas WHERE ativo = TRUE ORDER BY id ASC;
    `;

    for (const campaign of campaigns) {
      try {
        const result = await prospectPlaces(campaign.niche, campaign.cidade);
        await sql`
          UPDATE config_campanhas
          SET ultima_execucao = NOW()
          WHERE id = ${campaign.id};
        `;
        console.log(
          `[Campanhas] ${campaign.niche} / ${campaign.cidade}: ${result.inseridos} novos leads inseridos.`
        );
      } catch (err) {
        console.error(
          `[Campanhas] Falha na campanha ${campaign.niche} - ${campaign.cidade}:`,
          err
        );
      }
    }
  } catch (err) {
    console.error('[Campanhas] Erro ao carregar campanhas:', err);
  }
}

function isAuthorizedAdmin(headerValue: string | string[] | undefined): boolean {
  if (!ADMIN_API_KEY) return false;
  const token = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  return token === ADMIN_API_KEY;
}

interface EvolutionWebhookBody {
  event?: string;
  data?: {
    key?: {
      remoteJid?: string;
      remoteJidAlt?: string;
      fromMe?: boolean;
      id?: string;
    };
    pushName?: string;
    message?: {
      conversation?: string;
      extendedTextMessage?: { text?: string };
      imageMessage?: { caption?: string; mimetype?: string };
    };
  };
}

function extractPhoneFromJid(jid?: string, altJid?: string): string | null {
  const candidates = [jid, altJid].filter((v): v is string => Boolean(v));
  for (const candidate of candidates) {
    if (candidate.endsWith('@g.us') || candidate.includes('broadcast')) {
      return null;
    }
    if (candidate.endsWith('@s.whatsapp.net')) {
      const digits = candidate.split('@')[0]?.replace(/\D/g, '') ?? '';
      if (/^55\d{10,11}$/.test(digits)) {
        return digits;
      }
    }
  }
  return null;
}

async function bootstrap() {
  await initDatabase();
  console.log('[DB] Banco de dados PostgreSQL + pgvector inicializado.');

  // Carrega modelo Xenova/all-MiniLM-L6-v2 e garante seed inicial da knowledge_base sem atrasar /health
  warmupEmbeddings()
    .then(async () => {
      console.log('[Embeddings] Modelo Xenova/all-MiniLM-L6-v2 pronto em CPU.');
      const [{ total }] = await sql<{ total: number }[]>`
        SELECT COUNT(*)::int AS total FROM knowledge_base;
      `;
      if (total === 0) {
        const seeded = await seedKnowledgeBase();
        console.log(`[Seed] knowledge_base populada automaticamente (${seeded.inserted} itens).`);
      }
    })
    .catch((err) => console.error('[Embeddings/Seed] Erro na inicialização:', err));

  const app = Fastify({ logger: false });

  await app.register(cors, {
    origin: true,
    methods: ['GET', 'POST', 'OPTIONS'],
  });

  // Healthcheck para Easypanel
  app.get('/health', async (_request, reply) => {
    try {
      await sql`SELECT 1;`;
      return reply.send({ status: 'ok', timestamp: new Date().toISOString() });
    } catch (err) {
      return reply.status(503).send({ status: 'error', detail: String(err) });
    }
  });

  // Rota pública consumida pelo Cloudflare Pages (SSR)
  app.get<{ Params: { slug: string } }>('/api/site/:slug', async (request, reply) => {
    const { slug } = request.params;
    const [lead] = await sql<LeadRecord[]>`
      SELECT
        id,
        slug,
        nome,
        niche,
        telefone,
        endereco,
        cidade,
        rating,
        total_avaliacoes,
        dados_extras,
        status
      FROM leads
      WHERE slug = ${slug}
      LIMIT 1;
    `;

    if (!lead) {
      return reply.status(404).send({ error: 'Site demonstrativo não encontrado.' });
    }

    reply.header('Cache-Control', 'public, max-age=300');
    return reply.send(lead);
  });

  // Webhook Evolution API v2 (messages.upsert)
  app.post<{ Body: EvolutionWebhookBody }>('/webhook/evolution', async (request, reply) => {
    const payload = request.body;
    const eventName = payload?.event?.toLowerCase();

    if (eventName && eventName !== 'messages.upsert') {
      return reply.send({ ignored: true, reason: 'event_not_handled' });
    }

    const msgData = payload?.data;
    const key = msgData?.key;

    if (!key || key.fromMe === true) {
      return reply.send({ ignored: true, reason: 'from_me_or_empty' });
    }

    if (key.remoteJid?.endsWith('@g.us') || key.remoteJid === 'status@broadcast') {
      return reply.send({ ignored: true, reason: 'group_or_status' });
    }

    const phone = extractPhoneFromJid(key.remoteJid, key.remoteJidAlt);
    if (!phone) {
      return reply.send({ ignored: true, reason: 'invalid_sender_jid' });
    }

    // Verifica se o telefone pertence a um lead prospectado (nunca responde contatos pessoais)
    // Compara também com variação de 8/9 dígitos caso o WhatsApp omita ou inclua o 9º dígito no JID
    const phoneWithoutNinth =
      phone.length === 13 ? `${phone.slice(0, 4)}${phone.slice(5)}` : phone;

    const [lead] = await sql<LeadRecord[]>`
      SELECT *
      FROM leads
      WHERE telefone = ${phone} OR telefone = ${phoneWithoutNinth}
      LIMIT 1;
    `;

    if (!lead) {
      return reply.send({ ignored: true, reason: 'not_a_lead' });
    }

    if (lead.status === 'descartado') {
      return reply.send({ ignored: true, reason: 'lead_descartado' });
    }

    const messageObj = msgData?.message;
    const textContent =
      messageObj?.conversation ||
      messageObj?.extendedTextMessage?.text ||
      messageObj?.imageMessage?.caption ||
      '';

    let imageMedia = null;
    if (messageObj?.imageMessage) {
      try {
        imageMedia = await getBase64FromMediaMessage(key as Record<string, unknown>);
      } catch (err) {
        console.error(`[Webhook] Falha ao baixar mídia do lead ${lead.id}:`, err);
      }
    }

    if (!textContent.trim() && !imageMedia) {
      return reply.send({ ignored: true, reason: 'unsupported_message_type' });
    }

    await enqueueInboundMessage(lead, textContent, imageMedia);
    return reply.send({ ok: true, lead_id: lead.id });
  });

  // Rota administrativa: dispara prospecção manual e/ou cadastra campanha recorrente
  app.post<{
    Body: { niche?: string; cidade?: string; salvar_campanha?: boolean };
  }>('/api/admin/prospectar', async (request, reply) => {
    if (!isAuthorizedAdmin(request.headers['x-admin-key'])) {
      return reply.status(401).send({ error: 'Não autorizado.' });
    }

    const niche = request.body?.niche?.trim();
    const cidade = request.body?.cidade?.trim();
    const salvarCampanha = Boolean(request.body?.salvar_campanha);

    if (!niche || !cidade) {
      return reply.status(400).send({ error: 'Campos "niche" e "cidade" são obrigatórios.' });
    }

    if (salvarCampanha) {
      await sql`
        INSERT INTO config_campanhas (niche, cidade, ativo, ultima_execucao)
        VALUES (${niche}, ${cidade}, TRUE, NOW())
        ON CONFLICT (LOWER(niche), LOWER(cidade))
        DO UPDATE SET ativo = TRUE, ultima_execucao = NOW();
      `;
    }

    const summary = await prospectPlaces(niche, cidade);
    return reply.send({ ok: true, ...summary });
  });

  // Rota administrativa: resumo do funil
  app.get('/api/admin/stats', async (request, reply) => {
    if (!isAuthorizedAdmin(request.headers['x-admin-key'])) {
      return reply.status(401).send({ error: 'Não autorizado.' });
    }

    const statusRows = await sql<{ status: string; total: number }[]>`
      SELECT status, COUNT(*)::int AS total
      FROM leads
      GROUP BY status;
    `;

    const [{ total_mensagens }] = await sql<{ total_mensagens: number }[]>`
      SELECT COUNT(*)::int AS total_mensagens FROM mensagens;
    `;

    const [{ disparos_hoje }] = await sql<{ disparos_hoje: number }[]>`
      SELECT COUNT(*)::int AS disparos_hoje
      FROM leads
      WHERE status != 'novo'
        AND ultimo_contato >= date_trunc('day', NOW() AT TIME ZONE 'America/Sao_Paulo') AT TIME ZONE 'America/Sao_Paulo';
    `;

    const funil: Record<string, number> = {
      novo: 0,
      enviado: 0,
      em_negociacao: 0,
      fechado: 0,
      descartado: 0,
    };

    for (const row of statusRows) {
      funil[row.status] = row.total;
    }

    return reply.send({
      funil,
      total_leads: Object.values(funil).reduce((acc, n) => acc + n, 0),
      total_mensagens,
      disparos_hoje,
      limite_diario: MAX_DAILY_OUTREACH,
    });
  });

  // Agendamento de disparos: segunda a sexta, 09:00 às 17:59, a cada 12 minutos
  cron.schedule(
    '*/12 9-17 * * 1-5',
    () => {
      void runSafeOutreachCycle();
    },
    { timezone: 'America/Sao_Paulo' }
  );

  // Agendamento diário de campanhas recorrentes às 08:00 (segunda a sexta)
  cron.schedule(
    '0 8 * * 1-5',
    () => {
      void runScheduledCampaigns();
    },
    { timezone: 'America/Sao_Paulo' }
  );

  await app.listen({ port: PORT, host: HOST });
  console.log(`[Server] Flash Prospector rodando em http://${HOST}:${PORT}`);
}

bootstrap().catch((err) => {
  console.error('[Fatal] Falha ao iniciar Flash Prospector:', err);
  process.exit(1);
});
