import fs from 'node:fs';
import path from 'node:path';
import { env, pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers';

const MODEL_ID = 'Xenova/all-MiniLM-L6-v2';
const EXPECTED_DIMS = 384;

function resolveCacheDir(): string {
  const configured = process.env.MODEL_CACHE_DIR;
  if (configured && configured.trim().length > 0 && !(process.platform === 'win32' && configured.startsWith('/'))) {
    return path.resolve(configured.trim());
  }
  return process.platform === 'win32' ? path.resolve('./.cache') : '/app/.cache';
}

const cacheDir = resolveCacheDir();
fs.mkdirSync(cacheDir, { recursive: true });

env.cacheDir = cacheDir;
env.useFSCache = true;
env.allowRemoteModels = true;

let extractorInstance: FeatureExtractionPipeline | null = null;
let loadingPromise: Promise<FeatureExtractionPipeline> | null = null;

async function getExtractor(): Promise<FeatureExtractionPipeline> {
  if (extractorInstance) {
    return extractorInstance;
  }

  if (!loadingPromise) {
    loadingPromise = pipeline('feature-extraction', MODEL_ID, {
      device: 'cpu',
      dtype: 'fp32',
    })
      .then((instance) => {
        extractorInstance = instance;
        return instance;
      })
      .catch((err) => {
        loadingPromise = null;
        throw err;
      });
  }

  return loadingPromise;
}

/**
 * Pré-carrega o modelo ONNX em memória sem bloquear o startup do servidor.
 */
export async function warmupEmbeddings(): Promise<void> {
  await getExtractor();
}

/**
 * Gera um vetor normalizado de 384 dimensões para busca por similaridade de cosseno no pgvector.
 */
export async function generateEmbedding(text: string): Promise<number[]> {
  const cleanText = text.trim();
  if (!cleanText) {
    throw new Error('Texto vazio não pode gerar embedding.');
  }

  const extractor = await getExtractor();
  const output = await extractor(cleanText, {
    pooling: 'mean',
    normalize: true,
  });

  const vector = Array.from(output.data as Float32Array);
  if (vector.length !== EXPECTED_DIMS) {
    throw new Error(`Dimensão inesperada no embedding: ${vector.length} (esperado ${EXPECTED_DIMS}).`);
  }

  return vector;
}
