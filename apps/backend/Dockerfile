FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

# ── fetch: download all registry packages (cached until lockfile changes) ──
FROM base AS fetch
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/backend/package.json ./apps/backend/
COPY packages/shared/package.json ./packages/shared/
RUN pnpm fetch

# ── prod-deps: install prod-only deps (cached until package.json changes) ──
FROM fetch AS prod-deps
RUN pnpm install --offline --frozen-lockfile --prod

# ── builder: full install + build (reruns on source changes) ───────────────
FROM fetch AS builder
COPY tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY apps/backend ./apps/backend
RUN pnpm install --offline --frozen-lockfile
RUN pnpm --filter @language-app/shared build
RUN pnpm --filter @language-app/backend build

# ── runner: combine prod node_modules + built dist ─────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=prod-deps /app/packages/shared/package.json ./node_modules/@language-app/shared/package.json
COPY --from=builder /app/packages/shared/dist ./node_modules/@language-app/shared/dist
COPY --from=builder /app/apps/backend/dist ./dist
COPY --from=builder /app/apps/backend/package.json .
EXPOSE 3000
CMD ["node", "dist/index.js"]
