# syntax=docker/dockerfile:1
# Next.js site and admin panel (standalone server). Build from the repo root:
#   docker build -f apps/web/Dockerfile --build-arg NEXT_PUBLIC_SITE_URL=https://jamipartners.com -t jamipartners/web .
# The API is not needed during the build: pages are rendered on their first request and cached.

ARG NODE_IMAGE=node:26-alpine

FROM ${NODE_IMAGE} AS base
RUN npm install -g pnpm@10.34.5 --no-fund --no-audit --loglevel=error
WORKDIR /repo

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/content/package.json packages/content/
COPY packages/schemas/package.json packages/schemas/
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter "@jp/web..."
COPY tsconfig.base.json ./
COPY packages/schemas packages/schemas
COPY apps/web apps/web

# Baked in at build time: canonical URLs, sitemap, Open Graph, CSP, robots.txt and the /api
# rewrite target. Rebuild the image when one of them changes.
ARG NEXT_PUBLIC_SITE_URL
ARG SEARCH_INDEXING=on
ARG API_INTERNAL_URL=http://api:4100
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    NEXT_PUBLIC_SITE_URL=${NEXT_PUBLIC_SITE_URL} \
    SEARCH_INDEXING=${SEARCH_INDEXING} \
    API_INTERNAL_URL=${API_INTERNAL_URL}
RUN test -n "$NEXT_PUBLIC_SITE_URL" || { echo "Build arg NEXT_PUBLIC_SITE_URL is required"; exit 1; }
RUN pnpm --filter @jp/web build

FROM ${NODE_IMAGE} AS runtime
# HOSTNAME: listen on all interfaces (Docker sets HOSTNAME to the container id otherwise).
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
WORKDIR /app
COPY --from=build --chown=node:node /repo/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /repo/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /repo/apps/web/public ./apps/web/public
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD wget -qO /dev/null http://127.0.0.1:3000/robots.txt || exit 1
CMD ["node", "apps/web/server.js"]
