import { sql, type LeadExtras } from './db.js';

const SERPAPI_SEARCH_URL = 'https://serpapi.com/search.json';

interface SerpApiLocalResult {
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
  gps_coordinates?: {
    latitude: number;
    longitude: number;
  };
}

interface SerpApiMapsResponse {
  error?: string;
  local_results?: SerpApiLocalResult[];
  place_results?: SerpApiLocalResult;
}

export interface ProspectionSummary {
  niche: string;
  cidade: string;
  totalRetornados: number;
  inseridos: number;
  descartadosComSite: number;
  descartadosRating: number;
  descartadosTelefone: number;
  duplicadosOuIgnorados: number;
}

/**
 * Normaliza texto para criação de slugs limpos (sem acentos ou caracteres especiais).
 */
export function normalizeSlugText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Normaliza nicho para chave padronizada usada nos templates do frontend.
 */
export function normalizeNicheKey(rawNiche: string): string {
  const clean = normalizeSlugText(rawNiche);
  if (clean.includes('barbear')) return 'barbearia';
  if (
    clean.includes('estetica') ||
    clean.includes('salao') ||
    clean.includes('beleza') ||
    clean.includes('manicure') ||
    clean.includes('spa')
  ) {
    return 'estetica';
  }
  if (
    clean.includes('oficina') ||
    clean.includes('mecanica') ||
    clean.includes('auto') ||
    clean.includes('funilaria')
  ) {
    return 'oficina';
  }
  if (
    clean.includes('clinica') ||
    clean.includes('odonto') ||
    clean.includes('dentist') ||
    clean.includes('fisio') ||
    clean.includes('medic')
  ) {
    return 'clinica';
  }
  if (
    clean.includes('restaurante') ||
    clean.includes('pizzaria') ||
    clean.includes('hamburguer') ||
    clean.includes('lanchonete') ||
    clean.includes('churrasc')
  ) {
    return 'restaurante';
  }
  return clean || 'default';
}

/**
 * Normaliza o telefone brasileiro para 55 + DDD + 9 dígitos (13 dígitos exatos).
 * Retorna null para telefones fixos ou inválidos.
 */
export function normalizeBrazilianMobile(rawPhone?: string): string | null {
  if (!rawPhone) return null;

  let digits = rawPhone.replace(/\D/g, '');
  if (!digits) return null;

  // Remove zero inicial de código de área (ex: 011999998888 -> 11999998888)
  if (digits.startsWith('0') && digits.length === 12) {
    digits = digits.slice(1);
  }

  // Garante prefixo 55 quando vier apenas DDD + 9 dígitos (11 dígitos)
  if (digits.length === 11 && !digits.startsWith('55')) {
    digits = `55${digits}`;
  }

  // Validação estrita: 55 + DDD (11-99) + 9º dígito obrigatório + 8 dígitos
  if (!/^55[1-9]{2}9\d{8}$/.test(digits)) {
    return null;
  }

  return digits;
}

/**
 * Gera slug único combinando nome normalizado e os últimos 4 caracteres do place_id.
 */
export function buildLeadSlug(nome: string, placeId: string): string {
  const baseName = normalizeSlugText(nome).slice(0, 48).replace(/-+$/g, '') || 'empresa';
  const suffixRaw = placeId.replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
  const suffix = suffixRaw.slice(-4).padStart(4, '0');
  return `${baseName}-${suffix}`;
}

/**
 * Tenta extrair o bairro do endereço retornado pelo Google Maps via SerpAPI.
 */
function extractNeighborhood(address?: string): string | null {
  if (!address) return null;
  const match = address.match(/-\s*([^,-]+),\s*[^-]+-\s*[A-Z]{2}/);
  return match?.[1]?.trim() || null;
}

/**
 * Converte operating_hours / hours da SerpAPI em lista legível para o frontend.
 */
function normalizeOpeningHours(result: SerpApiLocalResult): string[] {
  const map = result.operating_hours ?? (typeof result.hours === 'object' ? result.hours : null);
  if (map) {
    return Object.entries(map).map(([day, period]) => `${day}: ${period}`);
  }
  if (typeof result.hours === 'string' && result.hours.trim()) {
    return [result.hours.trim()];
  }
  return [];
}

/**
 * Executa prospecção determinística via SerpAPI (engine=google_maps) e insere leads qualificados.
 */
export async function prospectPlaces(nicheInput: string, cidade: string): Promise<ProspectionSummary> {
  const apiKey = process.env.SERPAPI_API_KEY;
  if (!apiKey) {
    throw new Error('SERPAPI_API_KEY não configurada no ambiente.');
  }

  const query = `${nicheInput.trim()} em ${cidade.trim()}`;
  const params = new URLSearchParams({
    engine: 'google_maps',
    type: 'search',
    q: query,
    hl: 'pt-br',
    gl: 'br',
    api_key: apiKey,
  });

  const response = await fetch(`${SERPAPI_SEARCH_URL}?${params.toString()}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(25_000),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`SerpAPI erro ${response.status}: ${errorBody}`);
  }

  const data = (await response.json()) as SerpApiMapsResponse;
  if (data.error) {
    throw new Error(`SerpAPI retornou erro: ${data.error}`);
  }

  const places = data.local_results ?? (data.place_results ? [data.place_results] : []);
  const nicheKey = normalizeNicheKey(nicheInput);

  const summary: ProspectionSummary = {
    niche: nicheKey,
    cidade: cidade.trim(),
    totalRetornados: places.length,
    inseridos: 0,
    descartadosComSite: 0,
    descartadosRating: 0,
    descartadosTelefone: 0,
    duplicadosOuIgnorados: 0,
  };

  for (const place of places) {
    const placeId = place.place_id || place.data_id;
    if (!placeId || !place.title) {
      summary.duplicadosOuIgnorados++;
      continue;
    }

    // Filtro 1: Descartar imediatamente qualquer estabelecimento que já possua site
    if (place.website && place.website.trim().length > 0) {
      summary.descartadosComSite++;
      continue;
    }

    // Filtro 2: Exigir rating >= 4.2 e reviews >= 5
    const rating = place.rating ?? 0;
    const totalAvaliacoes = place.reviews ?? 0;
    if (rating < 4.2 || totalAvaliacoes < 5) {
      summary.descartadosRating++;
      continue;
    }

    // Filtro 3: Celular brasileiro válido com 13 dígitos (55 + DDD + 9 + 8 dígitos)
    const telefone = normalizeBrazilianMobile(place.phone);
    if (!telefone) {
      summary.descartadosTelefone++;
      continue;
    }

    const nome = place.title.trim();
    const slug = buildLeadSlug(nome, placeId);
    const extras: LeadExtras = {
      horarios: normalizeOpeningHours(place),
      bairro: extractNeighborhood(place.address),
      coordenadas: place.gps_coordinates
        ? {
            lat: place.gps_coordinates.latitude,
            lng: place.gps_coordinates.longitude,
          }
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
        rating,
        total_avaliacoes,
        dados_extras
      )
      VALUES (
        ${placeId},
        ${slug},
        ${nome},
        ${nicheKey},
        ${telefone},
        ${place.address ?? null},
        ${cidade.trim()},
        ${rating},
        ${totalAvaliacoes},
        ${sql.json(extras as any)}
      )
      ON CONFLICT (place_id) DO NOTHING
      RETURNING id;
    `;

    if (inserted.length > 0) {
      summary.inseridos++;
    } else {
      summary.duplicadosOuIgnorados++;
    }
  }

  return summary;
}
