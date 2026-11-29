import 'dotenv/config';
import { initDatabase, sql, toPgVector } from './db.js';
import { generateEmbedding } from './embeddings.js';

interface KnowledgeSeedItem {
  categoria: string;
  conteudo: string;
}

const INITIAL_KNOWLEDGE: KnowledgeSeedItem[] = [
  {
    categoria: 'objecao_preco',
    conteudo:
      'Quando o cliente achar R$ 297 caro ou pedir desconto: explicar com firmeza que um site profissional desse nível custa entre R$ 800 e R$ 1.500 em agências. O valor de R$ 297 é um pacote subsidiado exclusivo para negócios locais, já incluindo criação completa, domínio .com.br por 1 ano, hospedagem rápida e botão de WhatsApp. Não dar desconto abaixo de R$ 297.',
  },
  {
    categoria: 'condicao_pagamento',
    conteudo:
      'Se o cliente insistir muito no orçamento ou estiver com o caixa apertado, oferecer apenas a divisão no Pix em 2x sem juros: 50% de entrada (R$ 148,50) para iniciar a personalização e os outros 50% (R$ 148,50) somente na entrega final do site pronto com as fotos reais.',
  },
  {
    categoria: 'objecao_instagram',
    conteudo:
      'Quando o cliente disser que já tem Instagram e não precisa de site: explicar que o Instagram não aparece bem quando alguém pesquisa o serviço no Google (ex: "barbearia perto de mim" ou "oficina no bairro"). O site profissional coloca o link oficial direto no Google Maps/Perfil da Empresa, passa muito mais credibilidade para clientes novos e não depende de algoritmo.',
  },
  {
    categoria: 'objecao_tempo',
    conteudo:
      'Quando o cliente disser que está sem tempo agora ou pedir para ver depois: reforçar que ele não precisa fazer nada técnico. O modelo demonstrativo já está pronto no ar e a SiteFlash cuida de 100% da personalização em até 24 horas após ele mandar apenas 3 a 5 fotos e a lista de serviços aqui no WhatsApp.',
  },
  {
    categoria: 'duvida_mensalidade',
    conteudo:
      'Quando o cliente perguntar se tem mensalidade: deixar claro que NÃO existe mensalidade. O investimento é R$ 297 em pagamento único com 12 meses de domínio .com.br e hospedagem inclusos. Após 1 ano, a renovação anual de domínio + servidor é opcional e custa apenas R$ 147 por ano.',
  },
  {
    categoria: 'duvida_dominio',
    conteudo:
      'Quando o cliente perguntar sobre o endereço do site: está incluso o registro do domínio .com.br oficial com o nome da empresa (sujeito à disponibilidade) por 1 ano inteiro, além de certificado SSL (cadeado de segurança) e hospedagem em rede global de alta velocidade.',
  },
  {
    categoria: 'objecao_desconfianca',
    conteudo:
      'Quando o cliente perguntar como funciona a garantia ou se é confiável: lembrar que ele já está vendo o site demonstrativo real funcionando com o nome, endereço e avaliações do negócio dele. Além disso, existe a opção de começar pagando 50% (R$ 148,50) e quitar os outros 50% só quando o site oficial estiver personalizado no ar.',
  },
  {
    categoria: 'personalizacao_entrega',
    conteudo:
      'O que está incluído na entrega após a ativação: troca das imagens ilustrativas pelas fotos reais do local, equipe ou trabalhos feitos; ajuste dos serviços, horários e endereço; integração com o WhatsApp oficial do negócio e entrega do site pronto para vincular ao Perfil da Empresa no Google em até 24 horas.',
  },
  {
    categoria: 'fechamento_pix',
    conteudo:
      'Quando o cliente concordar em ativar o site ou pedir os dados para pagamento: informar a chave Pix configurada, o nome do titular, confirmar o valor (R$ 297 à vista ou R$ 148,50 de entrada se combinado 50/50) e pedir para enviar o comprovante aqui mesmo junto com as fotos e serviços que deseja exibir.',
  },
  {
    categoria: 'pos_pagamento',
    conteudo:
      'Quando o cliente enviar o comprovante Pix válido: agradecer pela confiança, confirmar o recebimento do pagamento, informar que a equipe SiteFlash já vai iniciar a personalização e entregar tudo pronto no ar em até 24 horas, e solicitar caso ainda falte alguma foto ou detalhe dos serviços.',
  },
];

/**
 * Popula a base de conhecimento inicial no pgvector de forma idempotente.
 */
export async function seedKnowledgeBase(force = false): Promise<{ inserted: number; skipped: number }> {
  if (force) {
    await sql`TRUNCATE TABLE knowledge_base RESTART IDENTITY;`;
  }

  let inserted = 0;
  let skipped = 0;

  for (const item of INITIAL_KNOWLEDGE) {
    const existing = await sql<{ id: number }[]>`
      SELECT id FROM knowledge_base
      WHERE categoria = ${item.categoria} AND conteudo = ${item.conteudo}
      LIMIT 1;
    `;

    if (existing.length > 0) {
      skipped++;
      continue;
    }

    const vector = await generateEmbedding(`${item.categoria}: ${item.conteudo}`);
    await sql`
      INSERT INTO knowledge_base (categoria, conteudo, embedding)
      VALUES (${item.categoria}, ${item.conteudo}, ${toPgVector(vector)}::vector);
    `;
    inserted++;
  }

  return { inserted, skipped };
}

const isDirectExecution =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop() || '');

if (isDirectExecution) {
  const force = process.argv.includes('--force');
  initDatabase()
    .then(() => seedKnowledgeBase(force))
    .then((result) => {
      console.log(`[Seed] Concluído: ${result.inserted} inseridos, ${result.skipped} já existentes.`);
      return sql.end();
    })
    .catch((err) => {
      console.error('[Seed] Erro ao popular knowledge_base:', err);
      process.exit(1);
    });
}
