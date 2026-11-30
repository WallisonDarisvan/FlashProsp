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
  embedding?: any;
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

export let isLocalDatabaseMode = false;

let rawPgClient: any = null;
let activeClient: any = null;

/**
 * Cria o adaptador PGlite para uso 100% autônomo local no Node.js/Windows
 */
function createPgliteAdapter(pglite: any) {
  function adapter(strings: any, ...values: any[]) {
    // Se invocado como função auxiliar: sql(leadIds)
    if (!strings || !Array.isArray(strings) || (strings as any).raw === undefined) {
      return { __isSqlHelper: true, value: strings };
    }

    return (async () => {
      let text = '';
      const params: any[] = [];

      for (let i = 0; i < strings.length; i++) {
        text += strings[i];
        if (i < values.length) {
          const val = values[i];
          if (val && typeof val === 'object' && val.__isSqlHelper && Array.isArray(val.value)) {
            if (val.value.length === 0) {
              text += '(NULL)';
            } else {
              const placeholders = val.value.map((v: any) => {
                params.push(v);
                return '$' + params.length;
              });
              text += `(${placeholders.join(', ')})`;
            }
          } else if (val && typeof val === 'object' && val.__isSqlJson) {
            params.push(val.val);
            text += '$' + params.length;
          } else {
            params.push(val);
            text += '$' + params.length;
          }
        }
      }

      const sanitizedText = text
        .replace(/::vector/gi, '')
        .replace(/USING\s+hnsw\s*\([^)]+\)/gi, '');

      const res = await pglite.query(sanitizedText, params);
      return res.rows;
    })();
  }

  adapter.json = (val: any) => ({ __isSqlJson: true, val: JSON.stringify(val) });
  adapter.array = (val: any) => val;
  adapter.end = async () => {
    try {
      await pglite.close();
    } catch {}
  };

  return adapter;
}

/**
 * Tagged template literal unificado `sql`
 */
export const sql: any = function (strings: any, ...values: any[]) {
  if (!activeClient) {
    throw new Error('Banco de dados ainda não foi inicializado. Chame initDatabase() primeiro.');
  }
  return activeClient(strings, ...values);
};

sql.json = (val: any) => {
  if (activeClient && typeof activeClient.json === 'function') {
    return activeClient.json(val);
  }
  return { __isSqlJson: true, val: JSON.stringify(val) };
};

sql.array = (val: any) => {
  if (activeClient && typeof activeClient.array === 'function') {
    return activeClient.array(val);
  }
  return val;
};

sql.end = async () => {
  if (activeClient && typeof activeClient.end === 'function') {
    return activeClient.end();
  }
};

/**
 * Converte vetor numérico em literal textual compatível com pgvector (`[0.1,0.2,...]`).
 */
export function toPgVector(embedding: number[]): string {
  return `[${embedding.join(',')}]`;
}

/**
 * Garante a extensão pgvector, criação das tabelas e índices essenciais na inicialização.
 * Se PostgreSQL remoto estiver indisponível no ambiente local, ativa o PGlite localmente.
 */
export async function initDatabase(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  let useLocal = process.env.USE_LOCAL_DB === 'true';

  if (!useLocal && connectionString) {
    try {
      const probeClient = postgres(connectionString, {
        max: 1,
        connect_timeout: 3,
        idle_timeout: 5,
        prepare: false,
      });
      await probeClient`SELECT 1 AS ok;`;
      await probeClient.end();

      rawPgClient = postgres(connectionString, {
        max: 10,
        idle_timeout: 20,
        connect_timeout: 15,
        prepare: false,
      });
      activeClient = rawPgClient;
      isLocalDatabaseMode = false;
      console.log('✓ Conectado ao PostgreSQL remoto com sucesso.');
    } catch (err: any) {
      console.warn(`[Database] PostgreSQL remoto indisponível na máquina local (${err.message}).`);
      console.warn('[Database] Ativando Modo Local (PGlite WebAssembly PostgreSQL 16) para visualização e operação 100% no localhost.');
      useLocal = true;
    }
  } else {
    useLocal = true;
  }

  if (useLocal) {
    const { PGlite } = await import('@electric-sql/pglite');
    const pgliteInstance = new PGlite();
    activeClient = createPgliteAdapter(pgliteInstance);
    isLocalDatabaseMode = true;
  }

  // 1. Criação das Tabelas
  if (!isLocalDatabaseMode) {
    try {
      await sql`CREATE EXTENSION IF NOT EXISTS vector;`;
    } catch (err: any) {
      console.warn('[Database] Aviso ao criar extensão vector:', err.message);
    }
  }

  // Módulo de Governança
  await sql`
    CREATE TABLE IF NOT EXISTS config_ia (
      id SERIAL PRIMARY KEY,
      nome_atendente TEXT NOT NULL DEFAULT 'Wallison',
      nome_marca TEXT NOT NULL DEFAULT 'SiteFlash',
      preco_cheio NUMERIC(10,2) NOT NULL DEFAULT 297.00,
      valor_renovacao_anual NUMERIC(10,2) NOT NULL DEFAULT 147.00,
      prazo_entrega TEXT NOT NULL DEFAULT 'em até 24 horas',
      regra_flexibilidade TEXT NOT NULL DEFAULT 'Nunca conceder desconto abaixo de R$ 297. Se o cliente insistir muito no orçamento, liberar no máximo 50% de entrada (R$ 148,50) para iniciar a personalização e 50% (R$ 148,50) na entrega final do site.',
      pix_chave TEXT NOT NULL DEFAULT 'pix@siteflash.pro',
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

  // Matriz de Objeções
  if (isLocalDatabaseMode) {
    await sql`
      CREATE TABLE IF NOT EXISTS matriz_objecoes (
        id SERIAL PRIMARY KEY,
        categoria TEXT NOT NULL,
        objecao_gatilho TEXT NOT NULL,
        diretriz_resposta TEXT NOT NULL,
        embedding TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW()
      );
    `;
  } else {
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
  }

  // Etapa 1.1: Histórico de Pesquisas
  await sql`
    CREATE TABLE IF NOT EXISTS pesquisas_historico (
      id SERIAL PRIMARY KEY,
      nicho TEXT NOT NULL,
      cidade_regiao TEXT NOT NULL,
      pagina_atual INT NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'em_andamento',
      total_capturado INT NOT NULL DEFAULT 0,
      esgotada_em TIMESTAMPTZ,
      ultima_execucao TIMESTAMPTZ DEFAULT NOW(),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  // Etapa 1.3: Lotes e Calendário de Safras
  await sql`
    CREATE TABLE IF NOT EXISTS lotes_safras (
      id SERIAL PRIMARY KEY,
      codigo TEXT UNIQUE NOT NULL,
      data_agendada DATE NOT NULL,
      status TEXT NOT NULL DEFAULT 'agendado',
      total_leads INT NOT NULL DEFAULT 20,
      disparos_concluidos INT NOT NULL DEFAULT 0,
      healthcheck_ok BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  // Tabela Mestre de Leads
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

  // Mensagens
  await sql`
    CREATE TABLE IF NOT EXISTS mensagens (
      id SERIAL PRIMARY KEY,
      lead_id INT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      direcao TEXT NOT NULL,
      conteudo TEXT NOT NULL,
      midia_tipo TEXT,
      midia_url TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `;

  // Logs de Atividades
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

  await sql`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_pesquisas_nicho_cidade
    ON pesquisas_historico (nicho, cidade_regiao);
  `;

  await ensureOperationalDefaults();
}

/**
 * Garante apenas os registros operacionais mínimos (config_ia e diretrizes iniciais de objeções)
 * caso o banco esteja vazio, sem inserir leads, safras, pesquisas ou logs fictícios.
 */
async function ensureOperationalDefaults(): Promise<void> {
  const [govCount] = await sql<{ count: number }[]>`SELECT COUNT(*)::int AS count FROM config_ia;`;
  if (!govCount || govCount.count === 0) {
    const pixChave = process.env.PIX_KEY || '';
    const pixTitular = process.env.PIX_OWNER || '';
    await sql`
      INSERT INTO config_ia (
        nome_atendente, nome_marca, preco_cheio, valor_renovacao_anual, prazo_entrega,
        pix_chave, pix_titular, pix_instituicao
      ) VALUES (
        'Wallison', 'SiteFlash', 297.00, 147.00, 'em até 24 horas',
        ${pixChave}, ${pixTitular}, ''
      );
    `;
  }

  const [objCount] = await sql<{ count: number }[]>`SELECT COUNT(*)::int AS count FROM matriz_objecoes;`;
  if (!objCount || objCount.count === 0) {
    const defaultObjections = [
      {
        categoria: 'objecao_preco',
        gatilho: 'Quando o cliente achar R$ 297 caro ou pedir desconto',
        resposta: 'Explicar com firmeza que um site profissional deste nível custa entre R$ 800 e R$ 1.500 no mercado. O valor de R$ 297 é taxa única promocional incluindo domínio .com.br por 1 ano, hospedagem de alta velocidade e botão de WhatsApp. Nunca baixar o valor.',
      },
      {
        categoria: 'condicao_pagamento',
        gatilho: 'Se o cliente insistir muito no orçamento ou estiver com o caixa apertado',
        resposta: 'Oferecer a divisão no Pix em 2x de R$ 148,50: 50% de entrada para iniciar a personalização e os 50% restantes somente na entrega final do site no ar.',
      },
      {
        categoria: 'objecao_instagram',
        gatilho: 'Quando o cliente disser que já tem Instagram e não precisa de site',
        resposta: 'Explicar que o Instagram não posiciona a empresa no topo do Google quando alguém pesquisa por serviços locais no bairro. O site profissional transmite muito mais credibilidade e atrai clientes que buscam no Google com alta intenção de compra.',
      },
      {
        categoria: 'objecao_tempo',
        gatilho: 'Quando o cliente disser que está sem tempo agora',
        resposta: 'Reforçar que ele não precisa fazer nada técnico. O modelo já está pronto no ar e nossa equipe cuida de 100% da personalização em até 24 horas após ele enviar fotos e serviços pelo WhatsApp.',
      },
      {
        categoria: 'duvida_mensalidade',
        gatilho: 'Quando o cliente perguntar se tem mensalidade',
        resposta: 'Deixar claro que NÃO existe mensalidade. O valor de R$ 297 é taxa única com 12 meses de domínio e hospedagem inclusos. Após 1 ano, a renovação anual de servidor + domínio é opcional e custa apenas R$ 147.',
      },
    ];

    for (const item of defaultObjections) {
      await sql`
        INSERT INTO matriz_objecoes (categoria, objecao_gatilho, diretriz_resposta, embedding)
        VALUES (${item.categoria}, ${item.gatilho}, ${item.resposta}, NULL);
      `;
    }
  }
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
