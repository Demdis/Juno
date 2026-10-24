# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS build
WORKDIR /app
ENV PNPM_HOME=/usr/local/share/pnpm
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY services/analysis-worker/pyproject.toml services/analysis-worker/pyproject.toml
RUN pnpm install --frozen-lockfile
COPY . .
ARG SOURCE_COMMIT=unknown
ARG RELEASE_VERSION=development
ARG SENTRY_UPLOAD_ENABLED=0
ENV JUNO_ADAPTER=node
ENV JUNO_RELEASE_VERSION=$RELEASE_VERSION
RUN --mount=type=secret,id=sentry_auth_token,env=SENTRY_AUTH_TOKEN \
	SENTRY_RELEASE="$RELEASE_VERSION" pnpm build && \
	find /app/build -type f -name '*.map' -delete && \
	echo "Built $SOURCE_COMMIT as $RELEASE_VERSION (Sentry upload: $SENTRY_UPLOAD_ENABLED)"

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
ENV PNPM_HOME=/usr/local/share/pnpm
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/build ./build
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/drizzle.control.config.ts ./drizzle.control.config.ts
COPY --from=build /app/drizzle.organization.config.ts ./drizzle.organization.config.ts
COPY --from=build /app/scripts ./scripts
COPY --from=build /app/src/lib/server/db ./src/lib/server/db
COPY docker/migrations /app/docker/migrations
COPY docker/web/start.sh /start.sh
COPY docker/web/migrate.sh /migrate.sh
ARG SOURCE_COMMIT=unknown
ARG RELEASE_VERSION=development
ARG RELEASE_COMPONENT=web
ARG MIGRATION_COMPATIBILITY
ARG MIGRATION_FINGERPRINT
COPY docker/release-manifest.mjs /release-manifest.mjs
RUN node /release-manifest.mjs && chmod +x /start.sh /migrate.sh
EXPOSE 3000
CMD ["/start.sh"]
