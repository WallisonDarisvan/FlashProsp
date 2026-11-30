import OpenAI from 'openai';
import { sql, type LeadRecord, type PesquisaHistoricoRecord, type LoteSafraRecord, logActivity, type LeadExtras } from './db.js';
import { getGovernanceConfig } from './governance.js';
import { normalizeBrazilianMobile, buildLeadSlug, normalizeNicheKey } from './places.js';

const SERPAPI_URL = 'https://serpapi.com/search.json';
const QUARANTINE_DAYS = 45;
const MAX_PAGES_PER_RUN = 5; // Trava de segurança para não queimar cota da SerpApi de uma vez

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

export interface MarketPairRecommendation {
  nicho: string;
  cidade: string;
  estado: string;
  justificativa: string;
}

/**
 * Sub-etapa 1.1: Agente Estrategista via DeepSeek.
 * Analisa o histórico de pesquisas no PostgreSQL e sugere o melhor par Nicho + Cidade no Brasil,
 * respeitando quarentena de 45 a 60 dias para buscas já esgotadas.
 */
export async function runMarketStrategist(): Promise<MarketPairRecommendation> {
  const config = await getGovernanceConfig();

  // Busca pesquisas realizadas recentemente
  const historico = await sql<PesquisaHistoricoRecord[]>`
    SELECT nicho, cidade_regiao, pagina_atual, status, total_capturado, esgotada_em, ultima_execucao
    FROM pesquisas_historico
    ORDER BY ultima_execucao DESC
    LIMIT 30;
  `;

  const historicoResumo = (historico as PesquisaHistoricoRecord[]).map((h: PesquisaHistoricoRecord) => ({
    nicho: h.nicho,
    local: h.cidade_regiao,
    status: h.status,
    total: h.total_capturado,
    data: h.ultima_execucao,
  }));

  const client = getDeepSeekClient();
  const promptEstrategista = config.prompt_estrategista || 'Defina o próximo par Nicho + Cidade com maior propensão de fechamento rápido.';

  const completion = await client.chat.completions.create({
    model: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
    messages: [
      {
        role: 'system',
        content: `Você é o Diretor de Inteligência de Mercado B2B da plataforma SiteFlash.
Sua missão é selecionar o próximo par [Nicho + Cidade/Região] no Brasil com a maior probabilidade de conversão rápida para venda de sites prontos (R$ 297).
CRITÉRIOS DE SELEÇÃO:
1. Nichos elegíveis com forte dependência de busca local e decisor direto: barbearia, estética/salão, oficina mecânica, clínica odontológica/médica, restaurante/pizzaria/hamburgueria.
2. Cidades com população entre 100.000 e 800.000 habitantes (mercado aquecido com menor concorrência predatória do que capitais gigantes como SP/RJ).
3. Regra de Quarentena: NÃO repita nenhuma combinação [Nicho + Cidade] já listada no histórico recente com status 'esgotada' nos últimos 45 dias.
4. Diretriz ativa: ${promptEstrategista}

HISTÓRICO RECENTE DE VARREDURAS:
${JSON.stringify(historicoResumo, null, 2)}

RESPONDA EXCLUSIVAMENTE EM JSON VÁLIDO:
{
  "nicho": "barbearia | estetica | oficina | clinica | restaurante",
  "cidade": "Nome da Cidade",
  "estado": "UF",
  "justificativa": "Breve justificativa técnica do porquê esse par é altamente propício hoje"
}`,
      },
      {
        role: 'user',
        content: 'Analise o cenário atual e forneça o próximo par ideal Nicho + Cidade.',
      },
    ],
    temperature: 0.4,
    response_format: { type: 'json_object' },
    thinking: { type: 'disabled' },
  } as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming & { thinking: { type: 'disabled' } });

  const raw = completion.choices[0]?.message?.content || '{}';
  try {
    const parsed = JSON.parse(raw);
    const nichoValidado = normalizeNicheKey(parsed.nicho || 'barbearia');
    const cidade = parsed.cidade?.trim() || 'Campina Grande';
    const estado = parsed.estado?.trim().toUpperCase() || 'PB';

    const recommendation: MarketPairRecommendation = {
      nicho: nichoValidado,
      cidade: `${cidade}, ${estado}`,
      estado,
      justificativa: parsed.justificativa || 'Excelente densidade de pequenos negócios e alta propensão de busca local.',
    };

    await logActivity(
      'etapa_1',
      'estrategista_mercado',
      `Estrategista IA selecionou: ${recommendation.nicho} em ${recommendation.cidade}. Justificativa: ${recommendation.justificativa}`
    );

    return recommendation;
  } catch (err) {
    console.warn('[Stage1] Falha ao parsear recomendação do estrategista:', err);
    return {
      nicho: 'barbearia',
      cidade: 'Campina Grande, PB',
      estado: 'PB',
      justificativa: 'Fallback automático: polo regional com alto número de estabelecimentos locais sem site.',
    };
  }
}

/**
 * Sub-etapa 1.1: Varredura Completa com Paginação SerpApi (`start = 0, 20, 40...`).
 * Consome páginas até esgotar ou até atingir o limite configurado por ciclo.
 * Salva com `ON CONFLICT (place_id) DO NOTHING` e atualiza `pesquisas_historico`.
 */
export async function runFullSerpApiPagination(
  nicho: string,
  cidade: string,
  maxPages = MAX_PAGES_PER_RUN
): Promise<{
  nicho: string;
  cidade: string;
  totalCapturado: number;
  paginasProcessadas: number;
  esgotada: boolean;
}> {
  const apiKey = process.env.SERPAPI_API_KEY;
  if (!apiKey) {
    throw new Error('SERPAPI_API_KEY não configurada no ambiente.');
  }

  // Verifica se a pesquisa já existe no histórico
  const [historicoExistente] = await sql<PesquisaHistoricoRecord[]>`
    SELECT * FROM pesquisas_historico
    WHERE nicho = ${nicho} AND cidade_regiao = ${cidade}
    ORDER BY id DESC LIMIT 1;
  `;

  // Se estiver esgotada e em quarentena (< 45 dias), bloqueia
  if (historicoExistente && historicoExistente.status === 'esgotada' && historicoExistente.esgotada_em) {
    const diasPassados = Math.floor(
      (Date.now() - new Date(historicoExistente.esgotada_em).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diasPassados < QUARANTINE_DAYS) {
      await logActivity(
        'etapa_1',
        'quarentena_bloqueio',
        `Pesquisa ${nicho} em ${cidade} está em quarentena (${diasPassados}/${QUARANTINE_DAYS} dias).`
      );
      return {
        nicho,
        cidade,
        totalCapturado: 0,
        paginasProcessadas: 0,
        esgotada: true,
      };
    }
  }

  let startOffset = historicoExistente?.status === 'em_andamento' ? historicoExistente.pagina_atual : 0;
  let totalInseridos = 0;
  let pagesCount = 0;
  let esgotada = false;

  for (let page = 0; page < maxPages; page++) {
    const query = `${nicho} em ${cidade}`;
    const params = new URLSearchParams({
      engine: 'google_maps',
      type: 'search',
      q: query,
      hl: 'pt',
      gl: 'br',
      start: String(startOffset),
      api_key: apiKey,
    });

    const response = await fetch(`${SERPAPI_URL}?${params.toString()}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      const errTxt = await response.text();
      throw new Error(`SerpApi erro HTTP ${response.status}: ${errTxt}`);
    }

    const data = (await response.json()) as {
      local_results?: Array<{
        place_id?: string;
        data_id?: string;
        title?: string;
        address?: string;
        phone?: string;
        website?: string;
        rating?: number;
        reviews?: number;
        operating_hours?: Record<string, string>;
        hours?: Record<string, string> | string;
        gps_coordinates?: { latitude: number; longitude: number };
      }>;
      serpapi_pagination?: { next?: string };
    };

    const results = data.local_results || [];
    if (results.length === 0) {
      esgotada = true;
      break;
    }

    for (const item of results) {
      const placeId = item.place_id || item.data_id;
      if (!placeId || !item.title) continue;

      const slug = buildLeadSlug(item.title, placeId);
      const rawWebsite = item.website?.trim() || null;

      const extras: LeadExtras = {
        horarios: item.operating_hours ? Object.entries(item.operating_hours).map(([d, h]) => `${d}: ${h}`) : [],
        bairro: item.address ? (item.address.match(/-\s*([^,-]+),/)?.[1]?.trim() || null) : null,
        coordenadas: item.gps_coordinates
          ? { lat: item.gps_coordinates.latitude, lng: item.gps_coordinates.longitude }
          : null,
      };

      const inserted = await sql<{ id: number }[]>`
        INSERT INTO leads (
          place_id,
          slug,
          nome,
          niche,
          telefone,
          endereco,
          cidade,
          website_raw,
          rating,
          total_avaliacoes,
          dados_extras,
          status
        ) VALUES (
          ${placeId},
          ${slug},
          ${item.title.trim()},
          ${nicho},
          ${item.phone?.trim() || ''},
          ${item.address?.trim() || null},
          ${cidade},
          ${rawWebsite},
          ${item.rating || 0},
          ${item.reviews || 0},
          ${sql.json(extras as any)},
          'minerado'
        )
        ON CONFLICT (place_id) DO NOTHING
        RETURNING id;
      `;

      if (inserted.length > 0) {
        totalInseridos++;
      }
    }

    pagesCount++;
    startOffset += 20;

    if (!data.serpapi_pagination?.next || results.length < 15) {
      esgotada = true;
      break;
    }
  }

  // Atualiza tabela de histórico de pesquisas
  const [existingRecord] = await sql<PesquisaHistoricoRecord[]>`
    SELECT id, total_capturado, esgotada_em
    FROM pesquisas_historico
    WHERE LOWER(nicho) = LOWER(${nicho}) AND LOWER(cidade_regiao) = LOWER(${cidade})
    ORDER BY id DESC LIMIT 1;
  `;

  if (existingRecord) {
    const updatedStatus = esgotada ? 'esgotada' : 'em_andamento';
    const esgotadaEm = esgotada ? (existingRecord.esgotada_em || new Date()) : null;
    await sql`
      UPDATE pesquisas_historico
      SET
        pagina_atual = ${startOffset},
        status = ${updatedStatus},
        total_capturado = total_capturado + ${totalInseridos},
        esgotada_em = ${esgotadaEm},
        ultima_execucao = NOW()
      WHERE id = ${existingRecord.id};
    `;
  } else {
    const esgotadaEm = esgotada ? new Date() : null;
    await sql`
      INSERT INTO pesquisas_historico (
        nicho,
        cidade_regiao,
        pagina_atual,
        status,
        total_capturado,
        esgotada_em,
        ultima_execucao
      ) VALUES (
        ${nicho},
        ${cidade},
        ${startOffset},
        ${esgotada ? 'esgotada' : 'em_andamento'},
        ${totalInseridos},
        ${esgotadaEm},
        NOW()
      );
    `;
  }

  await logActivity(
    'etapa_1',
    'varredura_serpapi',
    `Varredura SerpApi concluída para [${nicho} em ${cidade}]. Inseridos: ${totalInseridos}. Páginas: ${pagesCount}. Esgotada: ${esgotada}.`
  );

  return {
    nicho,
    cidade,
    totalCapturado: totalInseridos,
    paginasProcessadas: pagesCount,
    esgotada,
  };
}

/**
 * Sub-etapa 1.2: Filtro Determinístico de Código.
 * Descarta empresas sem celular brasileiro válido (55+DDD+9 dígitos) ou abaixo de rating 4.2 / 5 avaliações.
 */
export async function runDeterministicFilters(): Promise<{
  processados: number;
  descartados: number;
  candidatosRestantes: number;
}> {
  const rows = await sql<LeadRecord[]>`
    SELECT id, telefone, rating, total_avaliacoes
    FROM leads
    WHERE status = 'minerado';
  `;

  let descartados = 0;
  let aprovados = 0;

  for (const lead of rows) {
    const validMobile = normalizeBrazilianMobile(lead.telefone);
    const rating = Number(lead.rating) || 0;
    const reviews = lead.total_avaliacoes || 0;

    if (!validMobile || rating < 4.2 || reviews < 5) {
      await sql`
        UPDATE leads
        SET status = 'descartado_filtro'
        WHERE id = ${lead.id};
      `;
      descartados++;
    } else {
      // Normaliza o telefone garantido para formato brasileiro
      await sql`
        UPDATE leads
        SET telefone = ${validMobile}
        WHERE id = ${lead.id};
      `;
      aprovados++;
    }
  }

  await logActivity(
    'etapa_1',
    'filtro_deterministico',
    `Filtro Determinístico: ${rows.length} avaliados, ${descartados} descartados por telefone/nota, ${aprovados} aptos para análise de IA.`
  );

  return {
    processados: rows.length,
    descartados,
    candidatosRestantes: aprovados,
  };
}

/**
 * Sub-etapa 1.2: Pente Fino, Limpeza e Padronização via DeepSeek em Lote.
 * Analisa website (aprova sem site ou redes/linktree; descarta domínio institucional próprio),
 * filtra ruído de nicho (descarta fornecedores/cursos) e remove termos de SEO do nome comercial.
 */
export async function runBatchAiCleaning(batchSize = 20): Promise<{
  analisados: number;
  qualificados: number;
  descartados: number;
}> {
  const leads = await sql<LeadRecord[]>`
    SELECT id, nome, niche, website_raw, cidade, rating, total_avaliacoes
    FROM leads
    WHERE status = 'minerado'
    ORDER BY rating DESC, total_avaliacoes DESC
    LIMIT ${batchSize};
  `;

  if (leads.length === 0) {
    return { analisados: 0, qualificados: 0, descartados: 0 };
  }

  const client = getDeepSeekClient();
  const config = await getGovernanceConfig();

  const payloadCandidates = (leads as LeadRecord[]).map((l: LeadRecord) => ({
    id: l.id,
    nome_bruto: l.nome,
    nicho_informado: l.niche,
    website: l.website_raw,
    cidade: l.cidade,
  }));

  const completion = await client.chat.completions.create({
    model: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
    messages: [
      {
        role: 'system',
        content: `Você é o Auditor de Qualificação de Leads da plataforma SiteFlash.
Sua missão é filtrar ruídos e padronizar os dados dos estabelecimentos capturados no Google Maps.

REGRAS RÍGIDAS DE AVALIAÇÃO:
1. REGRA DO WEBSITE (CRÍTICO):
   - APROVAR (aprovado = true) se 'website' for nulo, vazio OU for apenas rede social/agregador (instagram.com, linktr.ee, facebook.com, wa.me, bio.site, tiktok.com, google.com).
   - REJEITAR (aprovado = false) se a empresa possuir um site/domínio institucional próprio ativo (ex: empresax.com.br, barbeariax.com, clinicay.med.br).
2. REGRA DO CLIENTE FINAL (RUÍDO):
   - REJEITAR se for fornecedor de insumos, curso profissionalizante, distribuidora atacadista ou franquia corporativa centralizada. Apenas o comércio ou prestador de serviço local deve ser aprovado.
3. PADRONIZAÇÃO DO NOME COMERCIAL:
   - Remova termos abusivos de SEO colocados no Maps (ex: "Oficina do João - Funilaria, Pintura Rápida e Freios Em Até 12x" -> "Oficina do João"). Deixe o nome natural, como o dono chamaria o negócio.
4. SUB-NICHO:
   - Defina o sub-nicho específico (ex: 'Barbearia Clássica', 'Estética Avançada', 'Oficina Mecânica Multimarcas', 'Clínica Odontológica Integrada').

Instrução de Governança adicional: ${config.prompt_limpeza}

RESPONDA EXCLUSIVAMENTE EM JSON VÁLIDO NO SEGUINTE FORMATO:
{
  "avaliacoes": [
    {
      "id": 123,
      "aprovado": true,
      "motivo_rejeicao": null,
      "tipo_presenca_web": "sem_site | rede_social | agregador | site_proprio",
      "nome_limpo": "Nome Comercial Limpo",
      "sub_nicho": "Sub-nicho Específico"
    }
  ]
}`,
      },
      {
        role: 'user',
        content: `Avalie o lote de estabelecimentos:\n${JSON.stringify(payloadCandidates, null, 2)}`,
      },
    ],
    temperature: 0.2,
    response_format: { type: 'json_object' },
    thinking: { type: 'disabled' },
  } as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming & { thinking: { type: 'disabled' } });

  const raw = completion.choices[0]?.message?.content || '{}';
  let qualificados = 0;
  let descartados = 0;

  try {
    const parsed = JSON.parse(raw) as {
      avaliacoes?: Array<{
        id: number;
        aprovado: boolean;
        motivo_rejeicao?: string;
        tipo_presenca_web: 'sem_site' | 'rede_social' | 'agregador' | 'site_proprio';
        nome_limpo: string;
        sub_nicho: string;
      }>;
    };

    const avaliacoes = parsed.avaliacoes || [];
    for (const item of avaliacoes) {
      if (item.aprovado) {
        await sql`
          UPDATE leads
          SET
            status = 'aprovado_qualificado',
            nome_limpo = ${item.nome_limpo || null},
            sub_nicho = ${item.sub_nicho || null},
            tipo_presenca_web = ${item.tipo_presenca_web || 'sem_site'}
          WHERE id = ${item.id};
        `;
        qualificados++;
      } else {
        await sql`
          UPDATE leads
          SET
            status = 'descartado_filtro',
            tipo_presenca_web = ${item.tipo_presenca_web || 'site_proprio'}
          WHERE id = ${item.id};
        `;
        descartados++;
      }
    }
  } catch (err) {
    console.error('[Stage1] Falha ao processar resposta do DeepSeek no lote de limpeza:', err);
  }

  await logActivity(
    'etapa_1',
    'limpeza_ia_lote',
    `Pente Fino IA em lote concluído: ${leads.length} analisados, ${qualificados} qualificados, ${descartados} descartados.`
  );

  return { analisados: leads.length, qualificados, descartados };
}

/**
 * Sub-etapa 1.3: Aprovação e Calendário em Lotes Fechados de Exatamente 20 Leads.
 * Agrupa os leads com status 'aprovado_qualificado' em lotes de 20 (ordenados por maior rating e avaliações)
 * e agenda para a próxima data disponível no calendário.
 */
export async function scheduleDailyBatches(): Promise<{
  lotesCriados: number;
  totalLeadsAgendados: number;
}> {
  const batchSize = 20;

  // Busca todos os leads aprovados que ainda não estão vinculados a nenhum lote
  const leadsAprovados = await sql<LeadRecord[]>`
    SELECT id, rating, total_avaliacoes
    FROM leads
    WHERE status = 'aprovado_qualificado' AND lote_id IS NULL
    ORDER BY rating DESC, total_avaliacoes DESC;
  `;

  if (leadsAprovados.length < batchSize) {
    return { lotesCriados: 0, totalLeadsAgendados: 0 };
  }

  // Descobre a última data agendada para continuar sequencialmente
  const [ultimoLote] = await sql<LoteSafraRecord[]>`
    SELECT data_agendada FROM lotes_safras
    ORDER BY data_agendada DESC, id DESC LIMIT 1;
  `;

  let nextDate = new Date();
  if (ultimoLote && ultimoLote.data_agendada) {
    const lastDate = new Date(ultimoLote.data_agendada);
    if (!isNaN(lastDate.getTime()) && lastDate >= nextDate) {
      nextDate = new Date(lastDate);
      nextDate.setDate(nextDate.getDate() + 1);
    }
  }

  let lotesCriados = 0;
  let totalAgendados = 0;

  // Divide em fatias de exatamente 20 leads
  for (let i = 0; i + batchSize <= leadsAprovados.length; i += batchSize) {
    const chunk = leadsAprovados.slice(i, i + batchSize);
    const dateStr = nextDate.toISOString().slice(0, 10);
    const codigoLote = `SAFRA-${dateStr.replace(/-/g, '')}-${lotesCriados + 1}`;

    const [lote] = await sql<LoteSafraRecord[]>`
      INSERT INTO lotes_safras (
        codigo,
        data_agendada,
        status,
        total_leads,
        disparos_concluidos,
        healthcheck_ok
      ) VALUES (
        ${codigoLote},
        ${dateStr},
        'agendado',
        ${chunk.length},
        0,
        false
      )
      RETURNING *;
    `;

    const leadIds = (chunk as LeadRecord[]).map((l: LeadRecord) => l.id);
    await sql`
      UPDATE leads
      SET
        lote_id = ${lote.id},
        status = 'agendado_lote'
      WHERE id IN ${sql(leadIds)};
    `;

    lotesCriados++;
    totalAgendados += chunk.length;

    // Próximo dia
    nextDate.setDate(nextDate.getDate() + 1);
  }

  await logActivity(
    'etapa_1',
    'agendamento_safras',
    `Agendamento de Safras: ${lotesCriados} lotes de 20 leads criados (${totalAgendados} leads agendados).`
  );

  return { lotesCriados, totalLeadsAgendados: totalAgendados };
}
