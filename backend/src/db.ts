import postgres from 'postgres';

export type LeadStatus =
  | 'minerado'
  | 'descartado_filtro'
  | 'aprovado_qualificado'
  | 'agendado_lote'
  | 'site_gerado'
  | 'pronto_para_disparo'
  | 'enviado'
  | 'em_negociacao'
  | 'followup_enviado'
  | 'fechado'
  | 'transbordo_humano'
  | 'descartado';

export interface LeadExtras {
  horarios?: string[];
  bairro?: string | null;
  coordenadas?: { lat: number; lng: number } | null;
}

export interface SitePayload {
  template_id: 'barbearia' | 'estetica' | 'oficina' | 'clinica' | 'restaurante' | 'default';
  accent_color: string;
  headline: string;
  subheadline: string;
  sobre_nos: string;
  servicos: Array<{ title: string; description: string; highlight?: string }>;
  faq: Array<{ pergunta: string; resposta: string }>;
}

export interface LeadRecord {
  id: number;
  place_id: string;
  slug: string;
  nome: string;
  nome_limpo: string | null;
  niche: string;
  sub_nicho: string | null;
  telefone: string;
  endereco: string | null;
  cidade: string | null;
  website_raw: string | null;
  tipo_presenca_web: 'sem_site' | 'rede_social' | 'agregador' | 'site_proprio';
  rating: string | number | null;
  total_avaliacoes: number | null;
  dados_extras: LeadExtras | null;
  status: LeadStatus;
  lote_id: number | null;
  site_payload: SitePayload | null;
  healthcheck_status: 'pendente' | 'valido' | 'falha';
  healthcheck_detalhes?: Record<string, unknown> | null;
  ultimo_contato: Date | null;
  ia_ativa: boolean;
  followup_count: number;
  followup_em: Date | null;
  created_at: Date;
}

export interface LoteSafraRecord {
  id: number;
  codigo: string;
  data_agendada: string; // YYYY-MM-DD
  status: 'agendado' | 'processando_sites' | 'pronto_para_disparo' | 'em_disparo' | 'concluido' | 'pausado';
  total_leads: number;
  disparos_concluidos: number;
  healthcheck_ok: boolean;
  created_at: Date;
}

export interface PesquisaHistoricoRecord {
  id: number;
  nicho: string;
  cidade_regiao: string;
  pagina_atual: number;
  status: 'em_andamento' | 'esgotada' | 'quarentena';
  total_capturado: number;
  esgotada_em: Date | null;
  ultima_execucao: Date;
  created_at: Date;
}

export interface ConfigIARecord {
  id: number;
  nome_atendente: string;
  nome_marca: string;
  preco_cheio: number;
  valor_renovacao_anual: number;
  prazo_entrega: string;
  regra_flexibilidade: string;
  pix_chave: string;
  pix_titular: string;
  pix_instituicao: string;
  travas_negativas: string[];
  gatilhos_transbordo: string[];
  prompt_estrategista: string;
  prompt_limpeza: string;
  prompt_copy_site: string;
  prompt_atendente_vendas: string;
  updated_at: Date;
}

export interface MatrizObjecaoRecord {
  id: number;
  categoria: string;
  objecao_gatilho: string;
  diretriz_resposta: string;
  embedding?: number[] | null;
  created_at: Date;
}

export interface MensagemRecord {
  id: number;
  lead_id: number;
  direcao: 'outbound' | 'inbound';
  conteudo: string;
  midia_tipo?: string | null;
  midia_url?: string | null;
  created_at: Date;
}

export interface LogAtividadeRecord {
  id: number;
  etapa: 'etapa_1' | 'etapa_2' | 'etapa_3' | 'governanca' | 'sistema';
  tipo: string;
  mensagem: string;
  metadados: Record<string, unknown> | null;
  created_at: Date;
}

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL não configurada no ambiente.');
}

export const sql = postgres(connectionString, {
  max: 10,
  idle_timeout: 20,
  connect_timeout: 15,
  prepare: false,
});

/**
 * Converte vetor numérico em literal textual compatível com pgvector (`[0.1,0.2,...]`).
 */
export function toPgVector(embedding: number[]): string {
  return `[${embedding.join(',')}]`;
}

/**
 * Garante a extensão pgvector, criação das tabelas e índices essenciais na inicialização.
 */
export async function initDatabase(): Promise<void> {
  await sql`CREATE EXTENSION IF NOT EXISTS vector;`;

  // 1. Módulo de Governança e Configuração da IA
  await sql`
    CREATE TABLE IF NOT EXISTS config_ia (
      id SERIAL PRIMARY KEY,
      nome_atendente TEXT NOT NULL DEFAULT 'Wallison',
      nome_marca TEXT NOT NULL DEFAULT 'SiteFlash',
      preco_cheio NUMERIC(10,2) NOT NULL DEFAULT 297.00,
      valor_renovacao_anual NUMERIC(10,2) NOT NULL DEFAULT 147.00,
      prazo_entrega TEXT NOT NULL DEFAULT 'em até 24 horas',
      regra_flexibilidade TEXT NOT NULL DEFAULT 'Nunca conceder desconto abaixo de R$ 297. Se o cliente insistir muito no orçamento, liberar no máximo 50% de entrada (R$ 148,50) para iniciar a personalização e 50% (R$ 148,50) na entrega final do site.',
      pix_chave TEXT NOT NULL DEFAULT 'pix@siteflash.com.br',
      pix_titular TEXT NOT NULL DEFAULT 'Wallison - SiteFlash',
      pix_instituicao TEXT NOT NULL DEFAULT 'Nubank',
      travas_negativas JSONB NOT NULL DEFAULT '["Não inventar funcionalidades fora dos 5 templates", "Limitar respostas no WhatsApp a 2 até 4 linhas curtas", "Não dar desconto abaixo de R$ 297", "Não prometer atendimento presencial"]'::jsonb,
      gatilhos_transbordo JSONB NOT NULL DEFAULT '["falar com atendente", "falar com humano", "atendente humano", "procon", "processo", "golpe", "advogado", "ligar para mim"]'::jsonb,
      prompt_estrategista TEXT NOT NULL DEFAULT 'Você é um estrategista sênior de expansão comercial B2B para micro e pequenas empresas no Brasil.',
      prompt_limpeza TEXT NOT NULL DEFAULT 'Você é um auditor de qualidade de dados cadastrais de empresas locais no Brasil.',
      prompt_copy_site TEXT NOT NULL DEFAULT 'Você é um copywriter de resposta direta focado em negócios locais e conversão rápida pelo WhatsApp.',
      prompt_atendente_vendas TEXT NOT NULL DEFAULT 'Você é o atendente consultivo oficial da SiteFlash. Você conversa de forma humana, calorosa, educada e direta.',
      updated_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  // Garante registro inicial único de governança
  const [govCount] = await sql<{ count: number }[]>`SELECT COUNT(*)::int AS count FROM config_ia;`;
  if (govCount.count === 0) {
    await sql`
      INSERT INTO config_ia (
        nome_atendente, nome_marca, preco_cheio, valor_renovacao_anual, prazo_entrega,
        pix_chave, pix_titular, pix_instituicao
      ) VALUES (
        'Wallison', 'SiteFlash', 297.00, 147.00, 'em até 24 horas',
        'pix@siteflash.com.br', 'Wallison - SiteFlash', 'Nubank'
      );
    `;
  }

  // 2. Matriz de Objeções (pgvector)
  await sql`
    CREATE TABLE IF NOT EXISTS matriz_objecoes (
      id SERIAL PRIMARY KEY,
      categoria TEXT NOT NULL,
      objecao_gatilho TEXT NOT NULL,
      diretriz_resposta TEXT NOT NULL,
      embedding VECTOR(384),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  // Se a tabela legada knowledge_base existir e matriz_objecoes estiver vazia, migra dados
  await sql`
    CREATE TABLE IF NOT EXISTS knowledge_base (
      id SERIAL PRIMARY KEY,
      categoria TEXT NOT NULL,
      conteudo TEXT NOT NULL,
      embedding VECTOR(384)
    );
  `;

  // 3. Etapa 1.1: Histórico e Controle de Varredura de Mercado
  await sql`
    CREATE TABLE IF NOT EXISTS pesquisas_historico (
      id SERIAL PRIMARY KEY,
      nicho TEXT NOT NULL,
      cidade_regiao TEXT NOT NULL,
      pagina_atual INT NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'em_andamento' CHECK (status IN ('em_andamento', 'esgotada', 'quarentena')),
      total_capturado INT NOT NULL DEFAULT 0,
      esgotada_em TIMESTAMPTZ,
      ultima_execucao TIMESTAMPTZ DEFAULT NOW(),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_pesquisas_nicho_cidade ON pesquisas_historico (LOWER(nicho), LOWER(cidade_regiao));`;

  // 4. Etapa 1.3: Calendário e Lotes de Safras (20 leads por lote)
  await sql`
    CREATE TABLE IF NOT EXISTS lotes_safras (
      id SERIAL PRIMARY KEY,
      codigo TEXT UNIQUE NOT NULL,
      data_agendada DATE NOT NULL,
      status TEXT NOT NULL DEFAULT 'agendado' CHECK (status IN ('agendado', 'processando_sites', 'pronto_para_disparo', 'em_disparo', 'concluido', 'pausado')),
      total_leads INT NOT NULL DEFAULT 20,
      disparos_concluidos INT NOT NULL DEFAULT 0,
      healthcheck_ok BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;
  await sql`CREATE INDEX IF NOT EXISTS idx_lotes_data ON lotes_safras (data_agendada, status);`;

  // 5. Tabela Mestre de Leads (com suporte completo às 3 etapas)
  await sql`
    CREATE TABLE IF NOT EXISTS leads (
      id SERIAL PRIMARY KEY,
      place_id TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      nome TEXT NOT NULL,
      nome_limpo TEXT,
      niche TEXT NOT NULL,
      sub_nicho TEXT,
      telefone TEXT NOT NULL,
      endereco TEXT,
      cidade TEXT,
      website_raw TEXT,
      tipo_presenca_web TEXT DEFAULT 'sem_site',
      rating NUMERIC(2,1),
      total_avaliacoes INT,
      dados_extras JSONB,
      status TEXT DEFAULT 'minerado',
      lote_id INT REFERENCES lotes_safras(id) ON DELETE SET NULL,
      site_payload JSONB,
      healthcheck_status TEXT DEFAULT 'pendente',
      healthcheck_detalhes JSONB,
      ultimo_contato TIMESTAMPTZ,
      ia_ativa BOOLEAN DEFAULT TRUE,
      followup_count INT DEFAULT 0,
      followup_em TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  // Migrações dinâmicas de colunas caso a tabela 'leads' já exista de versões anteriores
  await sql`
    DO $$
    BEGIN
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leads' AND column_name = 'nome_limpo') THEN
        ALTER TABLE leads ADD COLUMN nome_limpo TEXT;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leads' AND column_name = 'sub_nicho') THEN
        ALTER TABLE leads ADD COLUMN sub_nicho TEXT;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leads' AND column_name = 'website_raw') THEN
        ALTER TABLE leads ADD COLUMN website_raw TEXT;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leads' AND column_name = 'tipo_presenca_web') THEN
        ALTER TABLE leads ADD COLUMN tipo_presenca_web TEXT DEFAULT 'sem_site';
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leads' AND column_name = 'lote_id') THEN
        ALTER TABLE leads ADD COLUMN lote_id INT REFERENCES lotes_safras(id) ON DELETE SET NULL;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leads' AND column_name = 'site_payload') THEN
        ALTER TABLE leads ADD COLUMN site_payload JSONB;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leads' AND column_name = 'healthcheck_status') THEN
        ALTER TABLE leads ADD COLUMN healthcheck_status TEXT DEFAULT 'pendente';
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leads' AND column_name = 'healthcheck_detalhes') THEN
        ALTER TABLE leads ADD COLUMN healthcheck_detalhes JSONB;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leads' AND column_name = 'ia_ativa') THEN
        ALTER TABLE leads ADD COLUMN ia_ativa BOOLEAN DEFAULT TRUE;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leads' AND column_name = 'followup_count') THEN
        ALTER TABLE leads ADD COLUMN followup_count INT DEFAULT 0;
      END IF;
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'leads' AND column_name = 'followup_em') THEN
        ALTER TABLE leads ADD COLUMN followup_em TIMESTAMPTZ;
      END IF;
    END $$;
  `;

  // 6. Mensagens WhatsApp
  await sql`
    CREATE TABLE IF NOT EXISTS mensagens (
      id SERIAL PRIMARY KEY,
      lead_id INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      direcao TEXT NOT NULL CHECK (direcao IN ('outbound', 'inbound')),
      conteudo TEXT NOT NULL,
      midia_tipo TEXT,
      midia_url TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  // 7. Tabela de Logs de Atividade Unificados
  await sql`
    CREATE TABLE IF NOT EXISTS logs_atividades (
      id SERIAL PRIMARY KEY,
      etapa TEXT NOT NULL,
      tipo TEXT NOT NULL,
      mensagem TEXT NOT NULL,
      metadados JSONB,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  // Índices para máxima performance e integridade
  await sql`CREATE INDEX IF NOT EXISTS idx_leads_lote_status ON leads (lote_id, status);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_leads_ranking_aprovacao ON leads (status, rating DESC, total_avaliacoes DESC);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_leads_telefone ON leads (telefone);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_leads_slug ON leads (slug);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_leads_ultimo_contato ON leads (ultimo_contato);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_mensagens_lead_created ON mensagens (lead_id, created_at DESC);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_logs_created ON logs_atividades (created_at DESC);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_matriz_embedding_hnsw ON matriz_objecoes USING hnsw (embedding vector_cosine_ops);`;
}

/**
 * Registra uma entrada no log central de atividades
 */
export async function logActivity(
  etapa: 'etapa_1' | 'etapa_2' | 'etapa_3' | 'governanca' | 'sistema',
  tipo: string,
  mensagem: string,
  metadados?: Record<string, unknown>
): Promise<void> {
  try {
    await sql`
      INSERT INTO logs_atividades (etapa, tipo, mensagem, metadados)
      VALUES (${etapa}, ${tipo}, ${mensagem}, ${metadados ? sql.json(metadados as any) : null});
    `;
  } catch (err) {
    console.error('[LogActivity] Erro ao gravar log:', err);
  }
}
