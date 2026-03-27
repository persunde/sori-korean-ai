FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

# ── fetch: download all registry packages (cached until lockfile changes) ──
FROM base AS fetch
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/backend/package.json ./apps/backend/
COPY packages/shared/package.json ./packages/shared/
RUN pnpm fetch

# ── prod-deploy: resolve prod deps into a standalone dir ────────────────────
# Cached until package.json/lockfile changes — pnpm deploy handles symlinks
FROM fetch AS prod-deploy
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
RUN pnpm install --offline --frozen-lockfile
RUN pnpm --filter @language-app/shared build
RUN pnpm --filter @language-app/backend --prod deploy /app/deploy

# ── builder: compile backend source (reruns on source changes) ──────────────
FROM fetch AS builder
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY apps/backend ./apps/backend
RUN pnpm install --offline --frozen-lockfile
RUN pnpm --filter @language-app/shared build
RUN pnpm --filter @language-app/backend build

# ── runner: deployed node_modules + freshly built dist ─────────────────────
FROM node:22-alpine AS runner
WORKDIR /app
COPY --from=prod-deploy /app/deploy .
COPY --from=builder /app/apps/backend/dist ./dist
EXPOSE 3000
CMD ["node", "dist/index.js"]
