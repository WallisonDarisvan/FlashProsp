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

fastify.get('/api/stage1/leads', async (req: any) => {
  const status = req.query?.status as string | undefined;
  const search = req.query?.search as string | undefined;

  const countsRows = await sql<{ status: string; total: string }[]>`
    SELECT status, COUNT(*)::text as total FROM leads GROUP BY status;
  `;
  const counts: Record<string, number> = {
    total: 0,
    minerado: 0,
    aprovado_qualificado: 0,
    agendado_lote: 0,
    descartado_filtro: 0,
    site_gerado: 0,
    em_negociacao: 0,
    enviado: 0,
    fechado: 0,
  };
  countsRows.forEach((r: any) => {
    const n = Number(r.total) || 0;
    counts[r.status] = n;
    counts.total += n;
  });

  let leads: LeadRecord[] = [];
  if (status && status !== 'todos' && search && search.trim()) {
    const term = `%${search.trim()}%`;
    leads = await sql<LeadRecord[]>`
      SELECT * FROM leads
      WHERE status = ${status} AND (nome ILIKE ${term} OR cidade ILIKE ${term} OR telefone ILIKE ${term} OR niche ILIKE ${term})
      ORDER BY id DESC
      LIMIT 100;
    `;
  } else if (status && status !== 'todos') {
    leads = await sql<LeadRecord[]>`
      SELECT * FROM leads
      WHERE status = ${status}
      ORDER BY id DESC
      LIMIT 100;
    `;
  } else if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    leads = await sql<LeadRecord[]>`
      SELECT * FROM leads
      WHERE (nome ILIKE ${term} OR cidade ILIKE ${term} OR telefone ILIKE ${term} OR niche ILIKE ${term})
      ORDER BY id DESC
      LIMIT 100;
    `;
  } else {
    leads = await sql<LeadRecord[]>`
      SELECT * FROM leads
      ORDER BY id DESC
      LIMIT 100;
    `;
  }

  return { counts, leads };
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
function getMockDemoLead(slug: string): any {
  const normalized = slug.toLowerCase().replace(/^(demo|preview)-/, '');
  if (normalized.includes('barbearia')) {
    return {
      id: 9991,
      slug,
      nome: 'Barbearia Dom Black & Navalha',
      nome_limpo: 'Barbearia Dom Black',
      niche: 'barbearia',
      sub_nicho: 'Cortes & Barba Clássica',
      telefone: '43999998888',
      endereco: 'Rua das Palmeiras, 450 - Centro',
      cidade: 'Londrina - PR',
      rating: 4.9,
      total_avaliacoes: 142,
      dados_extras: { horarios: ['Seg-Sáb: 09:00 às 20:00'] },
      status: 'site_gerado',
      site_payload: {
        template_id: 'barbearia',
        accent_color: '#d4a359',
        headline: 'O Estilo e a Precisão que Você Merece na Navalha',
        subheadline: 'Barba alinhada, corte visagista e atendimento pontual sem fila de espera no WhatsApp.',
        sobre_nos: 'A Dom Black é referência em visagismo masculino, unindo a clássica barboterapia a técnicas modernas de acabamento e relaxamento.',
        servicos: [
          { title: 'Corte Degradê & Fade', description: 'Acabamento milimétrico na tesoura e máquina com visagismo facial.', highlight: 'Mais Pedido' },
          { title: 'Barboterapia com Toalha Quente', description: 'Esfoliação, hidratação de barba com ozônio e lâmina descartável.', highlight: 'Relax' },
          { title: 'Combo Executivo', description: 'Corte completo + Barba alinhada + Sobrancelha com desconto exclusivo.', highlight: 'Melhor Custo' }
        ],
        faq: [
          { pergunta: 'Precisa agendar com antecedência?', resposta: 'Sim, garantimos atendimento pontual sem fila agendando diretamente pelo WhatsApp.' },
          { pergunta: 'Quais as formas de pagamento aceitas?', resposta: 'Aceitamos Pix, dinheiro, cartões de crédito e débito.' }
        ]
      }
    };
  }
  if (normalized.includes('estetica')) {
    return {
      id: 9992,
      slug,
      nome: 'Clínica Glow & Estética Avançada',
      nome_limpo: 'Clínica Glow',
      niche: 'estetica',
      sub_nicho: 'Estética Facial e Corporal',
      telefone: '43999997777',
      endereco: 'Av. Higienópolis, 1200 - Bela Vista',
      cidade: 'Londrina - PR',
      rating: 5.0,
      total_avaliacoes: 189,
      dados_extras: { horarios: ['Seg-Sex: 08:30 às 19:30'] },
      status: 'site_gerado',
      site_payload: {
        template_id: 'estetica',
        accent_color: '#ec4899',
        headline: 'Realce sua Beleza Natural com Protocolos Exclusivos',
        subheadline: 'Tratamentos estéticos avançados, ambiente acolhedor e tecnologia de ponta para sua autoestima.',
        sobre_nos: 'Nossa clínica oferece os mais modernos procedimentos de rejuvenescimento facial, harmonização, cuidados corporais e drenagem.',
        servicos: [
          { title: 'Limpeza de Pele Profunda', description: 'Extração indolor, hidratação profunda e fototerapia com LED.', highlight: 'Essencial' },
          { title: 'Harmonização & Skinbooster', description: 'Preenchimento e hidratação profunda das camadas da pele para viço imediato.', highlight: 'Exclusivo' },
          { title: 'Drenagem Linfática & Modeladora', description: 'Redução de retenção de líquidos e alívio do inchaço corporal.', highlight: 'Bem-estar' }
        ],
        faq: [
          { pergunta: 'Como é feita a primeira avaliação?', resposta: 'A avaliação inicial é personalizada e você pode tirar todas as dúvidas diretamente no WhatsApp.' },
          { pergunta: 'Os procedimentos têm tempo de recuperação?', resposta: 'A maioria dos nossos protocolos permite retorno imediato às atividades cotidianas.' }
        ]
      }
    };
  }
  if (normalized.includes('oficina') || normalized.includes('auto')) {
    return {
      id: 9993,
      slug,
      nome: 'Auto Prime Centro Automotivo & Detailing',
      nome_limpo: 'Auto Prime',
      niche: 'oficina',
      sub_nicho: 'Mecânica e Estética Automotiva',
      telefone: '43999996666',
      endereco: 'Av. Tiradentes, 850 - Shangri-lá',
      cidade: 'Londrina - PR',
      rating: 4.8,
      total_avaliacoes: 215,
      dados_extras: { horarios: ['Seg-Sex: 08:00 às 18:00', 'Sáb: 08:00 às 12:00'] },
      status: 'site_gerado',
      site_payload: {
        template_id: 'oficina',
        accent_color: '#ef4444',
        headline: 'Cuidado Mecânico e Detailing de Alta Performance',
        subheadline: 'Revisão preventiva, diagnóstico computadorizado e estética veicular com garantia comprovada.',
        sobre_nos: 'A Auto Prime conta com equipamentos de última geração e equipe técnica qualificada para cuidar da segurança e do brilho do seu veículo.',
        servicos: [
          { title: 'Revisão Preventiva Completa', description: 'Troca de óleo, pastilhas de freio, filtros e suspensão com checklist de 40 itens.', highlight: 'Segurança' },
          { title: 'Polimento Técnico & Vitrificação', description: 'Proteção cerâmica para a pintura contra micro-riscos, raios UV e maresia.', highlight: 'Brilho Espelhado' },
          { title: 'Diagnóstico por Scanner', description: 'Identificação rápida e precisa de falhas eletrônicas no motor e injeção.', highlight: 'Precisão' }
        ],
        faq: [
          { pergunta: 'Vocês realizam orçamento sem compromisso?', resposta: 'Sim! Envie foto ou descrição do problema no WhatsApp e retornamos rapidamente.' },
          { pergunta: 'Os serviços têm garantia?', resposta: 'Sim, todas as peças e serviços contam com garantia de 3 a 12 meses.' }
        ]
      }
    };
  }
  if (normalized.includes('clinica') || normalized.includes('medica') || normalized.includes('odonto')) {
    return {
      id: 9994,
      slug,
      nome: 'Clínica Vida & Especialidades Médicas',
      nome_limpo: 'Clínica Vida',
      niche: 'clinica',
      sub_nicho: 'Consultório e Diagnóstico',
      telefone: '43999995555',
      endereco: 'Rua Senador Souza Naves, 600 - Centro',
      cidade: 'Londrina - PR',
      rating: 4.9,
      total_avaliacoes: 310,
      dados_extras: { horarios: ['Seg-Sex: 07:30 às 19:00'] },
      status: 'site_gerado',
      site_payload: {
        template_id: 'clinica',
        accent_color: '#06b6d4',
        headline: 'Sua Saúde em Boas Mãos com Atendimento Humanizado',
        subheadline: 'Corpo clínico multidisciplinar, exames rápidos e agendamento ágil de consultas pelo WhatsApp.',
        sobre_nos: 'Fundada para oferecer medicina de excelência, a Clínica Vida combina conforto, precisão diagnóstica e atenção integral à saúde da sua família.',
        servicos: [
          { title: 'Consultas Médicas Especializadas', description: 'Cardiologia, clínica geral, ortopedia, ginecologia e dermatologia.', highlight: 'Corpo Clínico' },
          { title: 'Exames Preventivos & Check-up', description: 'Bateria de exames laboratoriais e complementares com laudo rápido.', highlight: 'Prevenção' },
          { title: 'Atendimento e Triagem Ágil', description: 'Agende seu horário direto pelo WhatsApp sem espera telefônica.', highlight: 'Facilidade' }
        ],
        faq: [
          { pergunta: 'Atendem convênios ou somente particular?', resposta: 'Atendemos tanto planos de saúde conveniados quanto consultas particulares com condições especiais.' },
          { pergunta: 'Como solicitar o agendamento de consulta?', resposta: 'Basta clicar no botão do WhatsApp e nossa equipe responderá em poucos minutos.' }
        ]
      }
    };
  }
  if (normalized.includes('restaurante') || normalized.includes('bistro') || normalized.includes('gastronomia')) {
    return {
      id: 9995,
      slug,
      nome: 'Bistrô Donna Bella Gastronomia',
      nome_limpo: 'Bistrô Donna Bella',
      niche: 'restaurante',
      sub_nicho: 'Culinária Contemporânea & Delivery',
      telefone: '43999994444',
      endereco: 'Rua Santos, 320 - Jardim Londrinas',
      cidade: 'Londrina - PR',
      rating: 4.9,
      total_avaliacoes: 278,
      dados_extras: { horarios: ['Ter-Dom: 11:30 às 15:00 e 19:00 às 23:30'] },
      status: 'site_gerado',
      site_payload: {
        template_id: 'restaurante',
        accent_color: '#f97316',
        headline: 'Experiência Gastronômica Única com Sabores Marcantes',
        subheadline: 'Pratos artesanais, ingredientes frescos e cardápio digital completo para sua reserva ou pedido.',
        sobre_nos: 'O Bistrô Donna Bella une tradição e toques contemporâneos em receitas autorais preparadas com dedicação por chefs apaixonados pela alta gastronomia.',
        servicos: [
          { title: 'Almoço & Jantar Executivo', description: 'Menu completo com entrada, prato principal e sobremesa da casa.', highlight: 'Mais Pedido' },
          { title: 'Reserva de Mesas para Eventos', description: 'Ambiente aconchegante para comemorações, aniversários e encontros executivos.', highlight: 'Ambiente' },
          { title: 'Cardápio Digital & Delivery', description: 'Faça seu pedido diretamente pelo WhatsApp com entrega segura e pontual.', highlight: 'Praticidade' }
        ],
        faq: [
          { pergunta: 'É necessário fazer reserva com antecedência?', resposta: 'Recomendamos reserva para sextas, sábados e datas comemorativas.' },
          { pergunta: 'Possuem opções vegetarianas no menu?', resposta: 'Sim, temos deliciosos pratos vegetarianos e adaptações para intolerâncias.' }
        ]
      }
    };
  }
  return null;
}

const getSiteBySlugHandler = async (req: any, reply: any) => {
  const slug = String(req.params.slug).trim();
  const [lead] = await sql<LeadRecord[]>`
    SELECT id, slug, nome, nome_limpo, niche, sub_nicho, telefone, endereco, cidade, rating, total_avaliacoes, dados_extras, status, site_payload
    FROM leads
    WHERE slug = ${slug}
    LIMIT 1;
  `;

  if (!lead) {
    if (slug.startsWith('demo-') || slug.startsWith('preview-')) {
      const demoLead = getMockDemoLead(slug);
      if (demoLead) return demoLead;
    }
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
