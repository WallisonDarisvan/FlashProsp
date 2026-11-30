import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import cron from 'node-cron';
import {
  initDatabase,
  sql,
  logActivity,
  type LeadRecord,
  type LoteSafraRecord,
  type PesquisaHistoricoRecord,
} from './db.js';
import { warmupEmbeddings } from './embeddings.js';
import {
  getGovernanceConfig,
  updateGovernanceConfig,
  listObjections,
  upsertObjection,
  deleteObjection,
  revectorizeAllObjections,
  runSandboxSimulation,
} from './governance.js';
import {
  runMarketStrategist,
  runFullSerpApiPagination,
  runDeterministicFilters,
  runBatchAiCleaning,
  scheduleDailyBatches,
} from './stage1_mining.js';
import {
  enrichLoteSites,
  validateLoteHealthcheck,
} from './stage2_sites.js';
import {
  triggerNextScheduledOutreach,
  handleInboundWebhook,
  run24hFollowUpWorker,
  isWithinBusinessHours,
  getAntiBanJitterMs,
} from './stage3_sales.js';
import { getConnectionInfo, sendPresence, sendText } from './evolution.js';
import { renderAdminDashboardHtml } from './admin-ui.js';

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const ADMIN_API_KEY = process.env.ADMIN_API_KEY || '';

let isAutomationActive = true;
let isOutreachRunning = false;
let nextOutreachTimer: NodeJS.Timeout | null = null;

const fastify = Fastify({
  logger: {
    level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  },
});

// Habilita CORS irrestrito para o painel admin e o frontend Pages
await fastify.register(cors, {
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
});

// Suporte a requisições com corpo JSON ou texto
fastify.addContentTypeParser(['application/json', 'text/plain'], { parseAs: 'string' }, (req, body: string, done) => {
  if (!body || !body.trim()) {
    return done(null, {});
  }
  try {
    const json = JSON.parse(body);
    done(null, json);
  } catch (err: any) {
    done(err, undefined);
  }
});

// Middleware opcional de autenticação para endpoints protegidos
function verifyAdminAuth(req: any, reply: any, done: () => void) {
  if (!ADMIN_API_KEY) {
    return done();
  }
  const token = req.headers['x-api-key'] || req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (token !== ADMIN_API_KEY) {
    reply.status(401).send({ error: 'Acesso não autorizado. Chave de API inválida.' });
    return;
  }
  done();
}

// =========================================================================
// ROTAS DE FRONTEND & DASHBOARD ADMIN
// =========================================================================

fastify.get('/', async (req, reply) => {
  reply.type('text/html; charset=utf-8').send(renderAdminDashboardHtml());
});

fastify.get('/admin', async (req, reply) => {
  reply.type('text/html; charset=utf-8').send(renderAdminDashboardHtml());
});

// =========================================================================
// ROTAS DE SAÚDE E STATUS DO SISTEMA
// =========================================================================

fastify.get('/health', async () => {
  return { status: 'ok', uptime: process.uptime() };
});

fastify.get('/api/system/health', async () => {
  let pgOk = false;
  try {
    const [row] = await sql<{ ok: number }[]>`SELECT 1 AS ok;`;
    pgOk = row?.ok === 1;
  } catch {}

  let evolutionState = 'offline';
  try {
    const evoInfo = await getConnectionInfo(false);
    evolutionState = evoInfo.state;
  } catch {}

  return {
    postgres: pgOk ? 'online' : 'offline',
    evolution: evolutionState,
    deepseek: process.env.DEEPSEEK_API_KEY ? 'operacional' : 'sem_chave',
    automacao_ativa: isAutomationActive,
    horario_comercial: isWithinBusinessHours(),
  };
});

fastify.post('/api/system/toggle-automation', { preHandler: verifyAdminAuth }, async (req: any) => {
  const { active } = (req.body as { active?: boolean }) || {};
  isAutomationActive = active ?? !isAutomationActive;
  await logActivity('sistema', 'toggle_automacao', `Automação global ${isAutomationActive ? 'ativada' : 'pausada'}.`);
  return { active: isAutomationActive };
});

// =========================================================================
// ROTAS DO MÓDULO DE GOVERNANÇA DA IA
// =========================================================================

fastify.get('/api/governance/config', async () => {
  return getGovernanceConfig();
});

fastify.put('/api/governance/config', { preHandler: verifyAdminAuth }, async (req: any) => {
  const updated = await updateGovernanceConfig(req.body);
  return updated;
});

fastify.get('/api/governance/objections', async (req: any) => {
  const q = req.query?.q as string | undefined;
  return listObjections(q);
});

fastify.post('/api/governance/objections', { preHandler: verifyAdminAuth }, async (req: any) => {
  const item = await upsertObjection(req.body);
  return item;
});

fastify.delete('/api/governance/objections/:id', { preHandler: verifyAdminAuth }, async (req: any) => {
  const id = Number(req.params.id);
  const success = await deleteObjection(id);
  return { success };
});

fastify.post('/api/governance/revectorize', { preHandler: verifyAdminAuth }, async () => {
  const res = await revectorizeAllObjections();
  return res;
});

fastify.post('/api/governance/sandbox', { preHandler: verifyAdminAuth }, async (req: any) => {
  const result = await runSandboxSimulation(req.body);
  return result;
});

// =========================================================================
// ROTAS ETAPA 1: MINERAÇÃO INTELIGENTE & SAFRAS
// =========================================================================

fastify.get('/api/stage1/historico', async () => {
  const rows = await sql<PesquisaHistoricoRecord[]>`
    SELECT * FROM pesquisas_historico
    ORDER BY ultima_execucao DESC
    LIMIT 50;
  `;
  return rows;
});

fastify.post('/api/stage1/estrategista', { preHandler: verifyAdminAuth }, async () => {
  return runMarketStrategist();
});

fastify.post('/api/stage1/varredura', { preHandler: verifyAdminAuth }, async (req: any) => {
  const { nicho, cidade, maxPages } = req.body || {};
  if (!nicho || !cidade) {
    return { error: 'nicho e cidade são obrigatórios.' };
  }
  return runFullSerpApiPagination(nicho, cidade, maxPages);
});

fastify.post('/api/stage1/filtro-deterministico', { preHandler: verifyAdminAuth }, async () => {
  return runDeterministicFilters();
});

fastify.post('/api/stage1/limpeza-lote', { preHandler: verifyAdminAuth }, async (req: any) => {
  const batchSize = Number(req.body?.batchSize || 20);
  return runBatchAiCleaning(batchSize);
});

fastify.post('/api/stage1/agendar-lotes', { preHandler: verifyAdminAuth }, async () => {
  return scheduleDailyBatches();
});

fastify.get('/api/stage1/lotes', async () => {
  const rows = await sql<LoteSafraRecord[]>`
    SELECT * FROM lotes_safras
    ORDER BY data_agendada ASC, id ASC;
  `;
  return rows;
});

// =========================================================================
// ROTAS ETAPA 2: GERAÇÃO DE SITES DEMONSTRATIVOS
// =========================================================================

fastify.post('/api/stage2/gerar-sites/:loteId', { preHandler: verifyAdminAuth }, async (req: any) => {
  const loteId = Number(req.params.loteId);
  return enrichLoteSites(loteId);
});

fastify.post('/api/stage2/healthcheck/:loteId', { preHandler: verifyAdminAuth }, async (req: any) => {
  const loteId = Number(req.params.loteId);
  const { previewDomain } = req.body || {};
  return validateLoteHealthcheck(loteId, previewDomain);
});

// Rota consumida pelo frontend Pages para obter os dados do site por slug
const getSiteBySlugHandler = async (req: any, reply: any) => {
  const slug = String(req.params.slug).trim();
  const [lead] = await sql<LeadRecord[]>`
    SELECT id, slug, nome, nome_limpo, niche, sub_nicho, telefone, endereco, cidade, rating, total_avaliacoes, dados_extras, status, site_payload
    FROM leads
    WHERE slug = ${slug}
    LIMIT 1;
  `;

  if (!lead) {
    reply.status(404).send({ error: 'Lead não encontrado.' });
    return;
  }

  return lead;
};

fastify.get('/api/preview/:slug', getSiteBySlugHandler);
fastify.get('/api/site/:slug', getSiteBySlugHandler);

// =========================================================================
// ROTAS ETAPA 3: DISPAROS, VENDAS & WEBHOOK EVOLUTION
// =========================================================================

fastify.get('/api/stage3/fila-dia', async () => {
  const [loteHoje] = await sql<LoteSafraRecord[]>`
    SELECT * FROM lotes_safras
    WHERE data_agendada <= CURRENT_DATE
      AND status IN ('pronto_para_disparo', 'em_disparo')
    ORDER BY data_agendada ASC, id ASC
    LIMIT 1;
  `;

  let leads: LeadRecord[] = [];
  if (loteHoje) {
    leads = await sql<LeadRecord[]>`
      SELECT * FROM leads WHERE lote_id = ${loteHoje.id} ORDER BY id ASC;
    `;
  }

  return { lote: loteHoje || null, leads };
});

fastify.post('/api/stage3/disparar-proximo', { preHandler: verifyAdminAuth }, async () => {
  return triggerNextScheduledOutreach();
});

fastify.post('/api/stage3/followup-24h', { preHandler: verifyAdminAuth }, async () => {
  return run24hFollowUpWorker();
});

// Webhook da Evolution API v2
fastify.post('/api/evolution/webhook', async (req: any) => {
  try {
    return await handleInboundWebhook(req.body);
  } catch (err: any) {
    console.error('[EvolutionWebhook] Erro no processamento:', err);
    return { ok: false, error: err.message };
  }
});

// =========================================================================
// ROTAS CRM, LEADS E AUDITORIA
// =========================================================================

fastify.get('/api/leads', async (req: any) => {
  const status = req.query?.status as string | undefined;
  const search = req.query?.search as string | undefined;

  if (status && status !== 'todos' && search && search.trim()) {
    const term = `%${search.trim()}%`;
    return sql`
      SELECT * FROM leads
      WHERE status = ${status} AND (nome ILIKE ${term} OR cidade ILIKE ${term} OR telefone ILIKE ${term})
      ORDER BY rating DESC NULLS LAST, total_avaliacoes DESC NULLS LAST, id DESC
      LIMIT 100;
    `;
  } else if (status && status !== 'todos') {
    return sql`
      SELECT * FROM leads
      WHERE status = ${status}
      ORDER BY rating DESC NULLS LAST, total_avaliacoes DESC NULLS LAST, id DESC
      LIMIT 100;
    `;
  } else if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    return sql`
      SELECT * FROM leads
      WHERE (nome ILIKE ${term} OR cidade ILIKE ${term} OR telefone ILIKE ${term})
      ORDER BY rating DESC NULLS LAST, total_avaliacoes DESC NULLS LAST, id DESC
      LIMIT 100;
    `;
  }

  return sql`
    SELECT * FROM leads
    ORDER BY rating DESC NULLS LAST, total_avaliacoes DESC NULLS LAST, id DESC
    LIMIT 100;
  `;
});

fastify.get('/api/leads/:id', async (req: any, reply) => {
  const id = Number(req.params.id);
  const [lead] = await sql<LeadRecord[]>`SELECT * FROM leads WHERE id = ${id} LIMIT 1;`;
  if (!lead) {
    reply.status(404).send({ error: 'Lead não encontrado.' });
    return;
  }
  const mensagens = await sql`SELECT * FROM mensagens WHERE lead_id = ${id} ORDER BY id ASC;`;
  return { lead, mensagens };
});

fastify.post('/api/leads/:id/assumir', { preHandler: verifyAdminAuth }, async (req: any) => {
  const id = Number(req.params.id);
  await sql`
    UPDATE leads
    SET status = 'transbordo_humano', ia_ativa = FALSE, ultimo_contato = NOW()
    WHERE id = ${id};
  `;
  await logActivity('etapa_3', 'assumir_lead', `Atendente humano assumiu o lead #${id}. IA pausada.`);
  return { success: true };
});

fastify.post('/api/leads/:id/pausar-ia', { preHandler: verifyAdminAuth }, async (req: any) => {
  const id = Number(req.params.id);
  const { ativa } = req.body || {};
  await sql`
    UPDATE leads
    SET ia_ativa = ${Boolean(ativa)}
    WHERE id = ${id};
  `;
  return { success: true, ia_ativa: Boolean(ativa) };
});

fastify.post('/api/leads/:id/mensagem', { preHandler: verifyAdminAuth }, async (req: any) => {
  const id = Number(req.params.id);
  const { texto } = req.body || {};
  if (!texto || !texto.trim()) {
    return { error: 'Texto da mensagem é obrigatório.' };
  }

  const [lead] = await sql<LeadRecord[]>`SELECT * FROM leads WHERE id = ${id} LIMIT 1;`;
  if (!lead) return { error: 'Lead não encontrado.' };

  await sendPresence(lead.telefone, 'composing', 1500).catch(() => undefined);
  await sendText(lead.telefone, texto.trim(), 1200);

  await sql`
    INSERT INTO mensagens (lead_id, direcao, conteudo)
    VALUES (${lead.id}, 'outbound', ${texto.trim()});
  `;

  await sql`UPDATE leads SET ultimo_contato = NOW() WHERE id = ${lead.id};`;

  return { success: true };
});

fastify.get('/api/logs', async (req: any) => {
  const etapa = req.query?.etapa as string | undefined;
  if (etapa && etapa !== 'todas') {
    return sql`SELECT * FROM logs_atividades WHERE etapa = ${etapa} ORDER BY created_at DESC LIMIT 50;`;
  }
  return sql`SELECT * FROM logs_atividades ORDER BY created_at DESC LIMIT 50;`;
});

// KPIs para os 4 cards da Visão Geral
fastify.get('/api/kpis', async () => {
  const [{ total_leads }] = await sql<{ total_leads: number }[]>`SELECT COUNT(*)::int AS total_leads FROM leads;`;
  const [{ leads_hoje }] = await sql<{ leads_hoje: number }[]>`
    SELECT COUNT(*)::int AS leads_hoje
    FROM leads
    WHERE created_at >= date_trunc('day', NOW() AT TIME ZONE 'America/Sao_Paulo');
  `;
  const [{ disparos_hoje }] = await sql<{ disparos_hoje: number }[]>`
    SELECT COUNT(*)::int AS disparos_hoje
    FROM mensagens
    WHERE direcao = 'outbound'
      AND created_at >= date_trunc('day', NOW() AT TIME ZONE 'America/Sao_Paulo');
  `;
  const [{ negociacoes_ativas }] = await sql<{ negociacoes_ativas: number }[]>`
    SELECT COUNT(*)::int AS negociacoes_ativas
    FROM leads
    WHERE status IN ('em_negociacao', 'followup_enviado', 'transbordo_humano');
  `;
  const [{ total_fechados }] = await sql<{ total_fechados: number }[]>`
    SELECT COUNT(*)::int AS total_fechados
    FROM leads
    WHERE status = 'fechado';
  `;

  const config = await getGovernanceConfig();
  const precoCheio = Number(config.preco_cheio) || 297;
  const faturamentoTotal = total_fechados * precoCheio;

  return {
    total_leads,
    leads_hoje,
    disparos_hoje,
    limite_diario: Number(process.env.MAX_DAILY_OUTREACH || 20),
    negociacoes_ativas,
    total_fechados,
    faturamento_total: faturamentoTotal,
    preco_unitario: precoCheio,
    preview_domain: process.env.PREVIEW_DOMAIN || 'preview.siteflash.pro',
  };
});

// =========================================================================
// AGENDADORES EM SEGUNDO PLANO (CRON & JITTER ANTI-BAN)
// =========================================================================

function planNextOutreachTick() {
  if (nextOutreachTimer) {
    clearTimeout(nextOutreachTimer);
  }

  const jitterMs = getAntiBanJitterMs();
  console.log(`[Scheduler] Próximo disparo cadenciado agendado em ${Math.round(jitterMs / 60000)} minutos.`);

  nextOutreachTimer = setTimeout(async () => {
    nextOutreachTimer = null;
    if (isAutomationActive) {
      try {
        await triggerNextScheduledOutreach();
      } catch (err) {
        console.error('[Scheduler] Erro no ciclo de disparo:', err);
      }
    }
    planNextOutreachTick();
  }, jitterMs);
}

// Inicia o agendador de disparo anti-ban se a automação estiver ativa
planNextOutreachTick();

// Follow-up leve de 24h a cada hora durante horário comercial
cron.schedule('0 10-18 * * 1-6', async () => {
  if (isAutomationActive) {
    console.log('[Scheduler] Executando verificação de follow-up 24h...');
    try {
      await run24hFollowUpWorker();
    } catch (err) {
      console.error('[Scheduler] Erro no worker de follow-up:', err);
    }
  }
});

// =========================================================================
// INICIALIZAÇÃO DO SERVIDOR
// =========================================================================

async function startServer() {
  try {
    console.log('--- Inicializando Flash Prospector 2.0 (Autonomous B2B Engine) ---');
    await initDatabase();
    console.log('✓ Banco de dados PostgreSQL 16 + pgvector inicializado com sucesso.');

    void warmupEmbeddings()
      .then(async () => {
        const [{ pendentes }] = await sql<{ pendentes: number }[]>`
          SELECT COUNT(*)::int AS pendentes FROM matriz_objecoes WHERE embedding IS NULL;
        `;
        if (pendentes > 0) {
          await revectorizeAllObjections();
        }
      })
      .catch((err) => {
        console.warn('[Embeddings] Aviso durante warmup de embeddings:', err.message);
      });

    await fastify.listen({ port: PORT, host: HOST });
    console.log(`✓ Servidor HTTP ouvindo em http://${HOST}:${PORT}`);
  } catch (err) {
    console.error('Falha crítica ao iniciar servidor:', err);
    process.exit(1);
  }
}

void startServer();
