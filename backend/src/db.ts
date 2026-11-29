import postgres from 'postgres';

export type LeadStatus =
  | 'novo'
  | 'enviado'
  | 'em_negociacao'
  | 'fechado'
  | 'descartado';

export type LeadExtras = {
  horarios?: string[];
  bairro?: string | null;
  coordenadas?: { lat: number; lng: number } | null;
};

export interface LeadRecord {
  id: number;
  place_id: string;
  slug: string;
  nome: string;
  niche: string;
  telefone: string;
  endereco: string | null;
  cidade: string | null;
  rating: string | number | null;
  total_avaliacoes: number | null;
  dados_extras: LeadExtras | null;
  status: LeadStatus;
  ultimo_contato: Date | null;
  created_at: Date;
}

export interface MensagemRecord {
  id: number;
  lead_id: number;
  direcao: 'outbound' | 'inbound';
  conteudo: string;
  created_at: Date;
}

export interface CampanhaRecord {
  id: number;
  niche: string;
  cidade: string;
  ativo: boolean;
  ultima_execucao: Date | null;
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

  await sql`
    CREATE TABLE IF NOT EXISTS leads (
      id SERIAL PRIMARY KEY,
      place_id TEXT UNIQUE NOT NULL,
      slug TEXT UNIQUE NOT NULL,
      nome TEXT NOT NULL,
      niche TEXT NOT NULL,
      telefone TEXT NOT NULL,
      endereco TEXT,
      cidade TEXT,
      rating NUMERIC(2,1),
      total_avaliacoes INT,
      dados_extras JSONB,
      status TEXT DEFAULT 'novo' CHECK (status IN ('novo', 'enviado', 'em_negociacao', 'fechado', 'descartado')),
      ultimo_contato TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS mensagens (
      id SERIAL PRIMARY KEY,
      lead_id INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      direcao TEXT NOT NULL CHECK (direcao IN ('outbound', 'inbound')),
      conteudo TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS knowledge_base (
      id SERIAL PRIMARY KEY,
      categoria TEXT NOT NULL,
      conteudo TEXT NOT NULL,
      embedding VECTOR(384)
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS config_campanhas (
      id SERIAL PRIMARY KEY,
      niche TEXT NOT NULL,
      cidade TEXT NOT NULL,
      ativo BOOLEAN DEFAULT TRUE,
      ultima_execucao TIMESTAMPTZ
    );
  `;

  await sql`CREATE INDEX IF NOT EXISTS idx_leads_status_ranking ON leads (status, rating DESC, total_avaliacoes DESC);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_leads_telefone ON leads (telefone);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_leads_ultimo_contato ON leads (ultimo_contato);`;
  await sql`CREATE INDEX IF NOT EXISTS idx_mensagens_lead_created ON mensagens (lead_id, created_at DESC);`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS idx_campanhas_niche_cidade ON config_campanhas (LOWER(niche), LOWER(cidade));`;
  await sql`CREATE INDEX IF NOT EXISTS idx_kb_embedding_hnsw ON knowledge_base USING hnsw (embedding vector_cosine_ops);`;
}
