# syntax=docker/dockerfile:1
# Next.js site and admin panel (standalone server). Build from the repo root:
#   docker build -f apps/web/Dockerfile -t jamipartners/web .
# The API is not needed during the build: pages are rendered on their first request and cached.
# The site address is not baked in: it comes from SITE_URL when the container starts, so the same
# image runs on an IP address, a staging subdomain or jamipartners.com.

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

# The /api rewrite target is fixed at build time (service name jp-api in the stack).
# NEXT_PUBLIC_SITE_URL must stay unset here: Next.js would bake it into the build.
ARG API_INTERNAL_URL=http://jp-api:4100
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    API_INTERNAL_URL=${API_INTERNAL_URL}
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
