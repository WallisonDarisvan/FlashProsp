# Flash Prospector — Autonomous B2B Web Sales Engine

Plataforma 100% autônoma em código puro para prospecção local via SerpAPI (Google Maps), geração dinâmica de vitrines multi-nicho no Cloudflare Pages e negociação/fechamento via WhatsApp com DeepSeek (`deepseek-flash`) + RAG local (`pgvector` + `Xenova/all-MiniLM-L6-v2`).

## Estrutura do Monorepo

```text
.
├── backend/          # Fastify + PostgreSQL/pgvector + Transformers.js + Cron + Evolution API + DeepSeek
└── frontend-pages/   # Astro SSR para Cloudflare Pages (rotas dinâmicas /:slug por nicho)
```

---

## 1. Backend (`/backend`) — Easypanel / Docker (ARM64 & Linux)

### Banco de Dados (`pgvector`)

Crie um serviço PostgreSQL no Easypanel usando a imagem:

```text
pgvector/pgvector:pg16
```

Ao iniciar, o backend executa `initDatabase()` automaticamente criando `EXTENSION vector`, tabelas (`leads`, `mensagens`, `knowledge_base`, `config_campanhas`) e índices.

### Variáveis de Ambiente (`/backend/.env`)

Copie `/backend/.env.example` e configure no painel do Easypanel:

| Variável | Descrição | Exemplo |
| --- | --- | --- |
| `PORT` | Porta HTTP do Fastify | `3000` |
| `HOST` | Bind host no container | `0.0.0.0` |
| `ADMIN_API_KEY` | Chave do header `x-admin-key` | `chave_secreta_forte` |
| `PREVIEW_DOMAIN` | Domínio público do Cloudflare Pages | `preview.siteflash.com.br` |
| `DATABASE_URL` | Connection string do PostgreSQL 16 | `postgresql://postgres:senha@postgres:5432/flash_prospector` |
| `MODEL_CACHE_DIR` | Cache persistente do modelo ONNX (monte volume em `/app/.cache`) | `/app/.cache` |
| `SERPAPI_API_KEY` | Chave da SerpAPI para buscas no engine `google_maps` | `...` |
| `EVOLUTION_API_URL` | URL base da sua Evolution API v2 | `https://evo.seu-dominio.com` |
| `EVOLUTION_API_KEY` | Global/Instance API Key da Evolution | `...` |
| `EVOLUTION_INSTANCE` | Nome da instância conectada no WhatsApp | `siteflash` |
| `DEEPSEEK_API_KEY` | Chave da API DeepSeek | `sk-...` |
| `DEEPSEEK_MODEL` | Modelo comercial | `deepseek-flash` |
| `MAX_DAILY_OUTREACH` | Trava diária anti-ban | `28` |
| `PIX_KEY` | Chave Pix para fechamento | `pix@siteflash.com.br` |
| `PIX_OWNER` | Nome do titular do Pix | `Wallison - SiteFlash` |

### Build & Execução

```bash
cd backend
npm install
npm run typecheck
npm run seed      # Popula a knowledge_base inicial no pgvector
npm run start     # Inicia API, Webhook e Crons
```

Build Docker (ARM64 / Linux):

```bash
cd backend
docker build -t flash-prospector-backend .
```

> **Dica Easypanel:** Monte um volume persistente em `/app/.cache` para manter os pesos do modelo `Xenova/all-MiniLM-L6-v2` entre deploys e configure o Healthcheck para `GET /health`.

---

## 2. Configuração do Webhook na Evolution API v2

No painel ou endpoint de configuração da sua instância na Evolution API v2:

- **URL do Webhook:** `https://api.seu-dominio.com/webhook/evolution`
- **Eventos habilitados:** marque **`MESSAGES_UPSERT`** (`messages.upsert`)
- **Webhook Base64:** opcional (o backend busca a mídia via `POST /chat/getBase64FromMediaMessage/{instance}` quando recebe imagem).

---

## 3. Endpoints Principais do Backend

- `GET /health` — Healthcheck do serviço e conexão com PostgreSQL.
- `GET /api/site/:slug` — Retorna JSON do lead com `Cache-Control: public, max-age=300`.
- `POST /webhook/evolution` — Recebe mensagens WhatsApp, aplica debounce de 7s, RAG e responde com DeepSeek.
- `POST /api/admin/prospectar` *(header `x-admin-key`)* — Dispara busca no Google Maps (via SerpAPI) e opcionalmente salva campanha recorrente:
  ```json
  { "niche": "barbearia", "cidade": "Curitiba", "salvar_campanha": true }
  ```
- `GET /api/admin/stats` *(header `x-admin-key`)* — Resumo do funil (`novo`, `enviado`, `em_negociacao`, `fechado`, `descartado`) e disparos do dia.

---

## 4. Front-end (`/frontend-pages`) — Cloudflare Pages (Astro SSR)

### Desenvolvimento e Build Local

```bash
cd frontend-pages
npm install
npm run build
```

### Deploy no Cloudflare Pages

1. Conecte o repositório apontando o **Root directory** para `frontend-pages`.
2. **Build command:** `npm run build`
3. **Build output directory:** `dist`
4. Em **Settings → Environment variables** (Production & Preview), adicione:
   - `BACKEND_API_URL` = `https://api.seu-dominio.com` (URL pública do backend no Easypanel)
5. Opcionalmente via Wrangler CLI:
   ```bash
   cd frontend-pages
   npm run build
   npx wrangler pages deploy ./dist
   ```
