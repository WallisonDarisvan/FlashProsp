function getEvolutionConfig() {
  const baseUrl = process.env.EVOLUTION_API_URL?.replace(/\/+$/, '');
  const apiKey = process.env.EVOLUTION_API_KEY;
  const instance = process.env.EVOLUTION_INSTANCE;

  if (!baseUrl || !apiKey || !instance) {
    throw new Error(
      'Variáveis EVOLUTION_API_URL, EVOLUTION_API_KEY e EVOLUTION_INSTANCE são obrigatórias.'
    );
  }

  return { baseUrl, apiKey, instance };
}

async function evolutionRequest<T>(path: string, body: Record<string, unknown>): Promise<T> {
  const { baseUrl, apiKey } = getEvolutionConfig();
  const response = await fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: apiKey,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Evolution API ${path} falhou (${response.status}): ${errText}`);
  }

  return (await response.json()) as T;
}

/**
 * Envia mensagem de texto via Evolution API v2.
 */
export async function sendText(phone: string, text: string, delay = 2000): Promise<void> {
  const { instance } = getEvolutionConfig();
  await evolutionRequest(`/message/sendText/${encodeURIComponent(instance)}`, {
    number: phone,
    text,
    delay,
  });
}

/**
 * Envia indicador de digitação/presença no chat via Evolution API v2.
 */
export async function sendPresence(
  phone: string,
  presence: 'composing' | 'recording' | 'available' = 'composing',
  delay = 1500
): Promise<void> {
  const { instance } = getEvolutionConfig();
  await evolutionRequest(`/chat/sendPresence/${encodeURIComponent(instance)}`, {
    number: phone,
    presence,
    delay,
  });
}

/**
 * Envia mídia (imagem, vídeo ou documento) via Evolution API v2.
 */
export async function sendMedia(
  phone: string,
  media: string,
  options: {
    mediatype?: 'image' | 'video' | 'document';
    caption?: string;
    fileName?: string;
    delay?: number;
  } = {}
): Promise<void> {
  const { instance } = getEvolutionConfig();
  await evolutionRequest(`/message/sendMedia/${encodeURIComponent(instance)}`, {
    number: phone,
    mediatype: options.mediatype ?? 'image',
    media,
    caption: options.caption,
    fileName: options.fileName,
    delay: options.delay ?? 1500,
  });
}

export interface MediaBase64Result {
  base64: string;
  mimetype: string;
}

/**
 * Obtém o conteúdo base64 de uma imagem/mídia recebida no webhook da Evolution API v2.
 */
export async function getBase64FromMediaMessage(
  messageKey: Record<string, unknown>,
  convertToMp4 = false
): Promise<MediaBase64Result | null> {
  const { instance } = getEvolutionConfig();
  const payload = await evolutionRequest<{ base64?: string; mimetype?: string }>(
    `/chat/getBase64FromMediaMessage/${encodeURIComponent(instance)}`,
    {
      message: { key: messageKey },
      convertToMp4,
    }
  );

  if (!payload?.base64) {
    return null;
  }

  return {
    base64: payload.base64,
    mimetype: payload.mimetype || 'image/jpeg',
  };
}
