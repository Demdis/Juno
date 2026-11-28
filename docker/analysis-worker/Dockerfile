FROM node:24-bookworm-slim AS migrations
WORKDIR /app
COPY docker/migrations/package.json docker/migrations/package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund

FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim
WORKDIR /app
COPY services/analysis-worker/pyproject.toml services/analysis-worker/uv.lock ./
COPY services/analysis-worker/src ./src
RUN UV_HTTP_TIMEOUT=300 uv sync --frozen --no-dev
ENV PYTHONUNBUFFERED=1
COPY docker/analysis-worker/start.sh /start.sh
RUN chmod +x /start.sh
CMD ["/start.sh"]

COPY --from=migrations /usr/local/bin/node /usr/local/bin/node
COPY --from=migrations /app/node_modules /app/node_modules
COPY drizzle /app/drizzle
COPY docker/migrations /app/docker/migrations
COPY docker/web/migrate.sh /migrate.sh
ARG SOURCE_COMMIT=unknown
ARG RELEASE_VERSION=development
ARG RELEASE_COMPONENT=worker
ARG MIGRATION_COMPATIBILITY
ARG MIGRATION_FINGERPRINT
COPY docker/release-manifest.mjs /release-manifest.mjs
RUN node /release-manifest.mjs && chmod +x /migrate.sh
