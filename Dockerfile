# syntax=docker/dockerfile:1

FROM node:22-alpine AS manifests
WORKDIR /app
# On a slow connection pnpm would skip a big optional package, and the build would fail later.
ENV CI=true COREPACK_ENABLE_DOWNLOAD_PROMPT=0 \
  pnpm_config_fetch_timeout=600000 pnpm_config_store_dir=/pnpm/store pnpm_config_cache_dir=/pnpm/cache
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack enable && corepack install
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/shared/package.json packages/shared/

# The installations take turns, so that each one reuses what the previous one downloaded.

FROM manifests AS api-build
RUN --mount=type=cache,id=pnpm,target=/pnpm,sharing=locked \
  pnpm install --frozen-lockfile --filter @product-scan/api...
COPY . .
RUN pnpm --filter @product-scan/api build

FROM manifests AS web-build
RUN --mount=type=cache,id=pnpm,target=/pnpm,sharing=locked \
  pnpm install --frozen-lockfile --filter @product-scan/web...
COPY . .
RUN pnpm --filter @product-scan/web build

FROM manifests AS api-dependencies
RUN --mount=type=cache,id=pnpm,target=/pnpm,sharing=locked \
  pnpm install --frozen-lockfile --prod --filter @product-scan/api

FROM node:22-alpine AS api
WORKDIR /app/apps/api
ENV NODE_ENV=production PORT=3000
COPY --from=api-dependencies /app/node_modules /app/node_modules
COPY --from=api-dependencies /app/apps/api ./
COPY --from=api-build /app/apps/api/dist ./dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --start-interval=1s \
  CMD wget -qO /dev/null http://127.0.0.1:3000/api/health
CMD ["node", "dist/server.js"]

# This variant of Nginx never runs as root.
FROM nginxinc/nginx-unprivileged:stable-alpine AS web
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=web-build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=30s --start-interval=1s \
  CMD wget -qO /dev/null http://127.0.0.1:8080/
