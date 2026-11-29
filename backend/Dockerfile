FROM node:22-slim

WORKDIR /app

# Dependências mínimas de sistema para runtime ONNX / ARM64 e healthcheck
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Diretório persistente para cache do modelo Xenova/all-MiniLM-L6-v2
RUN mkdir -p /app/.cache

ENV NODE_ENV=production
ENV MODEL_CACHE_DIR=/app/.cache
ENV PORT=3000

COPY package*.json ./
RUN npm install --omit=dev

COPY tsconfig.json ./
COPY src ./src

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
  CMD curl -fsS http://localhost:3000/health || exit 1

CMD ["./node_modules/.bin/tsx", "src/index.ts"]
