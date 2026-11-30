import OpenAI from 'openai';
import { sql, toPgVector, type ConfigIARecord, type MatrizObjecaoRecord, logActivity } from './db.js';
import { generateEmbedding } from './embeddings.js';

export type ConfigIaRecord = ConfigIARecord;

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
 * Obtém as configurações ativas de Governança da IA no PostgreSQL.
 */
export async function getGovernanceConfig(): Promise<ConfigIARecord> {
  const [row] = await sql<ConfigIARecord[]>`
    SELECT * FROM config_ia ORDER BY id ASC LIMIT 1;
  `;

  if (row) {
    return row;
  }

  // Fallback caso a tabela esteja vazia: cria registro inicial
  const [inserted] = await sql<ConfigIARecord[]>`
    INSERT INTO config_ia (
      nome_atendente,
      nome_marca,
      preco_cheio,
      valor_renovacao_anual,
      prazo_entrega,
      regra_flexibilidade,
      pix_chave,
      pix_titular,
      pix_instituicao,
      travas_negativas,
      gatilhos_transbordo,
      prompt_estrategista,
      prompt_limpeza,
      prompt_copy_site,
      prompt_atendente_vendas
    ) VALUES (
      'Wallison',
      'SiteFlash',
      297.00,
      147.00,
      'até 24 horas',
      'Nunca baixar o valor total de R$ 297. Liberar no máximo 50% de entrada (R$ 148,50) + 50% na entrega final se insistir.',
      'contato@siteflash.pro',
      'Wallison - SiteFlash',
      'Nubank',
      ARRAY[
        'Não prometer funcionalidades fora dos 5 templates base (como e-commerce com carrinho, área de membros ou sistemas sob medida)',
        'Limitar respostas no WhatsApp a no máximo 2 a 4 linhas objetivas',
        'Nunca enviar áudio ou ligar para o cliente'
      ],
      ARRAY['procon', 'advogado', 'processo', 'golpe', 'fraude', 'falar com atendente', 'humano', 'gerente'],
      'Analise o histórico e escolha o par Nicho + Cidade no Brasil com maior propensão de fechamento rápido.',
      'Filtre ruído, aprove quem não tem site ou usa redes sociais/linktree, remova SEO do nome comercial.',
      'Crie copy persuasiva e autêntica destacando a nota real no Google e serviços do ramo.',
      'Venda consultiva em tom natural, curto e cordial estilo WhatsApp. Defenda o valor de R$ 297.'
    )
    RETURNING *;
  `;

  return inserted;
}

/**
 * Atualiza as configurações de Governança da IA.
 */
export async function updateGovernanceConfig(
  updates: Partial<Omit<ConfigIARecord, 'id' | 'updated_at'>>
): Promise<ConfigIARecord> {
  const current = await getGovernanceConfig();

  const [updated] = await sql<ConfigIARecord[]>`
    UPDATE config_ia
    SET
      nome_atendente = ${updates.nome_atendente ?? current.nome_atendente},
      nome_marca = ${updates.nome_marca ?? current.nome_marca},
      preco_cheio = ${updates.preco_cheio ?? current.preco_cheio},
      valor_renovacao_anual = ${updates.valor_renovacao_anual ?? current.valor_renovacao_anual},
      prazo_entrega = ${updates.prazo_entrega ?? current.prazo_entrega},
      regra_flexibilidade = ${updates.regra_flexibilidade ?? current.regra_flexibilidade},
      pix_chave = ${updates.pix_chave ?? current.pix_chave},
      pix_titular = ${updates.pix_titular ?? current.pix_titular},
      pix_instituicao = ${updates.pix_instituicao ?? current.pix_instituicao},
      travas_negativas = ${updates.travas_negativas ?? current.travas_negativas},
      gatilhos_transbordo = ${updates.gatilhos_transbordo ?? current.gatilhos_transbordo},
      prompt_estrategista = ${updates.prompt_estrategista ?? current.prompt_estrategista},
      prompt_limpeza = ${updates.prompt_limpeza ?? current.prompt_limpeza},
      prompt_copy_site = ${updates.prompt_copy_site ?? current.prompt_copy_site},
      prompt_atendente_vendas = ${updates.prompt_atendente_vendas ?? current.prompt_atendente_vendas},
      updated_at = NOW()
    WHERE id = ${current.id}
    RETURNING *;
  `;

  await logActivity(
    'governanca',
    'atualizacao_config',
    'Configurações de Governança da IA atualizadas pelo administrador.'
  );

  return updated;
}

/**
 * Lista todas as objeções da Matriz de Governança.
 */
export async function listObjections(filter?: string): Promise<MatrizObjecaoRecord[]> {
  if (filter && filter.trim().length > 0) {
    const term = `%${filter.trim()}%`;
    return sql<MatrizObjecaoRecord[]>`
      SELECT id, categoria, objecao_gatilho, diretriz_resposta, created_at
      FROM matriz_objecoes
      WHERE (categoria ILIKE ${term} OR objecao_gatilho ILIKE ${term} OR diretriz_resposta ILIKE ${term})
      ORDER BY id ASC;
    `;
  }

  return sql<MatrizObjecaoRecord[]>`
    SELECT id, categoria, objecao_gatilho, diretriz_resposta, created_at
    FROM matriz_objecoes
    ORDER BY id ASC;
  `;
}

/**
 * Insere ou atualiza um item na Matriz de Objeções com re-vetorização automática via Xenova/all-MiniLM-L6-v2.
 */
export async function upsertObjection(data: {
  id?: number;
  categoria: string;
  objecao_gatilho: string;
  diretriz_resposta: string;
}): Promise<MatrizObjecaoRecord> {
  const textToEmbed = `${data.categoria}: ${data.objecao_gatilho} -> ${data.diretriz_resposta}`;
  const embedding = await generateEmbedding(textToEmbed);
  const vectorStr = toPgVector(embedding);

  if (data.id) {
    const [updated] = await sql<MatrizObjecaoRecord[]>`
      UPDATE matriz_objecoes
      SET
        categoria = ${data.categoria},
        objecao_gatilho = ${data.objecao_gatilho},
        diretriz_resposta = ${data.diretriz_resposta},
        embedding = ${vectorStr}::vector
      WHERE id = ${data.id}
      RETURNING id, categoria, objecao_gatilho, diretriz_resposta, created_at;
    `;
    await logActivity('governanca', 'atualizacao_objecao', `Objeção #${data.id} atualizada e re-vetorizada no pgvector.`);
    return updated;
  }

  const [inserted] = await sql<MatrizObjecaoRecord[]>`
    INSERT INTO matriz_objecoes (
      categoria,
      objecao_gatilho,
      diretriz_resposta,
      embedding
    ) VALUES (
      ${data.categoria},
      ${data.objecao_gatilho},
      ${data.diretriz_resposta},
      ${vectorStr}::vector
    )
    RETURNING id, categoria, objecao_gatilho, diretriz_resposta, created_at;
  `;

  await logActivity('governanca', 'criacao_objecao', `Nova objeção #${inserted.id} cadastrada e vetorizada.`);
  return inserted;
}

/**
 * Remove uma objeção da Matriz.
 */
export async function deleteObjection(id: number): Promise<boolean> {
  const deleted = await sql<{ id: number }[]>`
    DELETE FROM matriz_objecoes WHERE id = ${id} RETURNING id;
  `;
  if (deleted.length > 0) {
    await logActivity('governanca', 'exclusao_objecao', `Objeção #${id} excluída da matriz.`);
    return true;
  }
  return false;
}

/**
 * Re-vetoriza todas as objeções cadastradas na matriz.
 */
export async function revectorizeAllObjections(): Promise<{ total: number; atualizadas: number }> {
  const rows = await sql<{ id: number; categoria: string; objecao_gatilho: string; diretriz_resposta: string }[]>`
    SELECT id, categoria, objecao_gatilho, diretriz_resposta
    FROM matriz_objecoes;
  `;

  let count = 0;
  for (const row of rows) {
    const textToEmbed = `${row.categoria}: ${row.objecao_gatilho} -> ${row.diretriz_resposta}`;
    const embedding = await generateEmbedding(textToEmbed);
    const vectorStr = toPgVector(embedding);
    await sql`
      UPDATE matriz_objecoes
      SET embedding = ${vectorStr}::vector
      WHERE id = ${row.id};
    `;
    count++;
  }

  await logActivity('governanca', 'revetorizacao_completa', `Re-vetorização concluída: ${count} objeções reprocessadas.`);
  return { total: rows.length, atualizadas: count };
}

/**
 * Busca por similaridade de cosseno na Matriz de Objeções via pgvector.
 */
export async function findRelevantObjections(
  query: string,
  limit = 3
): Promise<Array<{ id: number; categoria: string; objecao_gatilho: string; diretriz_resposta: string; similarity: number }>> {
  try {
    const embedding = await generateEmbedding(query);
    const vectorStr = toPgVector(embedding);

    const matches = await sql<Array<{ id: number; categoria: string; objecao_gatilho: string; diretriz_resposta: string; similarity: number }>>`
      SELECT
        id,
        categoria,
        objecao_gatilho,
        diretriz_resposta,
        1 - (embedding <=> ${vectorStr}::vector) AS similarity
      FROM matriz_objecoes
      WHERE embedding IS NOT NULL
      ORDER BY embedding <=> ${vectorStr}::vector
      LIMIT ${limit};
    `;
    return matches;
  } catch (err) {
    console.warn('[Governance] Erro na busca de objeções no pgvector:', err);
    return [];
  }
}

/**
 * Executa uma simulação no Sandbox sem disparar nenhuma mensagem externa.
 */
export async function runSandboxSimulation(params: {
  leadSimulado?: {
    nome?: string;
    niche?: string;
    cidade?: string;
    rating?: number;
    total_avaliacoes?: number;
  };
  historico?: Array<{ role: 'user' | 'assistant'; content: string }>;
  mensagemUsuario: string;
}): Promise<{
  reply: string;
  objecoesDetectadas: Array<{ categoria: string; objecao: string; similarity: number }>;
  gatilhoTransbordoAcionado?: string | null;
  statusAcao: 'none' | 'fechado' | 'descartado' | 'transbordo_humano';
}> {
  const config = await getGovernanceConfig();

  // 1. Verifica gatilhos de transbordo humano nas travas negativas
  const userTextLower = params.mensagemUsuario.toLowerCase();
  for (const trigger of config.gatilhos_transbordo) {
    if (userTextLower.includes(trigger.toLowerCase().trim())) {
      return {
        reply: `[TRANSBORDO ACIONADO]: A palavra-chave '${trigger}' foi detectada. A IA pausou a conversa e notificou o atendente humano.`,
        objecoesDetectadas: [],
        gatilhoTransbordoAcionado: trigger,
        statusAcao: 'transbordo_humano',
      };
    }
  }

  // 2. Busca RAG na Matriz de Objeções
  const matches = await findRelevantObjections(params.mensagemUsuario, 3);
  const ragSection = matches.length > 0
    ? matches.map((m, i) => `${i + 1}. [${m.categoria}] (similaridade ${Number(m.similarity).toFixed(2)}): Gatilho="${m.objecao_gatilho}" -> Diretriz="${m.diretriz_resposta}"`).join('\n')
    : 'Nenhuma objeção similar encontrada na matriz.';

  // 3. Monta o Prompt Governança
  const lead = params.leadSimulado ?? {
    nome: 'Empresa Teste',
    niche: 'barbearia',
    cidade: 'Campina Grande, PB',
    rating: 4.8,
    total_avaliacoes: 32,
  };

  const systemPrompt = `Você é ${config.nome_atendente}, consultor da ${config.nome_marca}. Você está atendendo o dono de um negócio local no WhatsApp.
REGRAS COMERCIAIS RÍGIDAS:
- Preço cheio do site: R$ ${config.preco_cheio} (pagamento único).
- Renovação anual opcional: R$ ${config.valor_renovacao_anual}/ano.
- Prazo de entrega: ${config.prazo_entrega}.
- Regra de flexibilidade: ${config.regra_flexibilidade}.
- Dados Pix: Chave ${config.pix_chave} (${config.pix_titular} - ${config.pix_instituicao}).

TRAVAS NEGATIVAS INEGOCIÁVEIS:
${config.travas_negativas.map((t: string) => `- ${t}`).join('\n')}

ESTILO DE RESPOSTA:
- Mensagem curta (2 a 4 linhas no máximo), direta, educada e no tom do WhatsApp.
- Nunca use jargões difíceis nem force venda agressiva.

DADOS DO CLIENTE:
- Nome: ${lead.nome} (${lead.niche})
- Local: ${lead.cidade}
- Avaliação: ${lead.rating} estrelas (${lead.total_avaliacoes} avaliações)

MATRIZ DE OBJEÇÕES RECUPERADA (RAG LOCAL):
${ragSection}

FORMATO DE RESPOSTA (JSON ESTRITO):
{
  "reply": "sua resposta curta de WhatsApp",
  "status_action": "none"
}
Valores permitidos para "status_action": "none", "fechado", "descartado".`;

  const chatMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: systemPrompt },
  ];

  if (params.historico && params.historico.length > 0) {
    for (const msg of params.historico.slice(-8)) {
      chatMessages.push({ role: msg.role, content: msg.content });
    }
  }

  chatMessages.push({ role: 'user', content: params.mensagemUsuario });

  const client = getDeepSeekClient();
  const completion = await client.chat.completions.create({
    model: process.env.DEEPSEEK_MODEL || 'deepseek-flash',
    messages: chatMessages,
    temperature: 0.3,
    max_tokens: 350,
    response_format: { type: 'json_object' },
    thinking: { type: 'disabled' },
  } as OpenAI.Chat.ChatCompletionCreateParamsNonStreaming & { thinking: { type: 'disabled' } });

  const raw = completion.choices[0]?.message?.content || '{}';
  let reply = 'Olá! Como posso te ajudar com o site da sua empresa?';
  let statusAction: 'none' | 'fechado' | 'descartado' = 'none';

  try {
    const parsed = JSON.parse(raw);
    if (parsed.reply) reply = parsed.reply;
    if (parsed.status_action === 'fechado' || parsed.status_action === 'descartado') {
      statusAction = parsed.status_action;
    }
  } catch {
    reply = raw.replace(/```json|```/gi, '').trim() || reply;
  }

  return {
    reply,
    objecoesDetectadas: matches.map((m) => ({
      categoria: m.categoria,
      objecao: m.objecao_gatilho,
      similarity: Number(m.similarity),
    })),
    gatilhoTransbordoAcionado: null,
    statusAcao: statusAction,
  };
}
