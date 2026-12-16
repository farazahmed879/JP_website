# syntax=docker/dockerfile:1
# Express API. Build from the repo root:
#   docker build -f apps/api/Dockerfile -t jamipartners/api .
# Workspace packages (@jp/*) are bundled into dist/ by esbuild; only npm dependencies are installed.

ARG NODE_IMAGE=node:26-alpine

FROM ${NODE_IMAGE} AS base
RUN npm install -g pnpm@10.34.5 --no-fund --no-audit --loglevel=error
WORKDIR /repo

# Dependencies first, so source changes reuse this layer.
FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/content/package.json packages/content/
COPY packages/schemas/package.json packages/schemas/
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --filter "@jp/api..."
COPY tsconfig.base.json ./
COPY packages/content packages/content
COPY packages/schemas packages/schemas
COPY apps/api apps/api
RUN pnpm --filter @jp/api build
# A standalone folder with dist/ and production dependencies only.
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm --filter @jp/api deploy --prod --legacy /out

FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production \
    API_PORT=4100 \
    STORAGE_DIR=/data/storage
WORKDIR /app
COPY --from=build /out/package.json ./
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /out/dist ./dist
# Uploaded images and CVs live on a volume mounted here; the app runs as the unprivileged "node" user.
RUN mkdir -p /data/storage && chown node:node /data/storage
VOLUME ["/data/storage"]
USER node
EXPOSE 4100
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD wget -qO /dev/null http://127.0.0.1:4100/api/health || exit 1
CMD ["node", "--enable-source-maps", "dist/server.js"]
