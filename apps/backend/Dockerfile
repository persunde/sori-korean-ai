FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

# ── deps layer: fetch registry packages before copying source ──────────────
FROM base AS deps
WORKDIR /app
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY apps/backend/package.json ./apps/backend/
COPY packages/shared/package.json ./packages/shared/
RUN pnpm fetch

# ── builder: install + build everything ────────────────────────────────────
FROM deps AS builder
COPY . .
RUN pnpm install --offline --frozen-lockfile
RUN pnpm --filter @language-app/shared build
RUN pnpm --filter @language-app/backend build
# pnpm deploy resolves workspace deps into a self-contained directory
RUN pnpm --filter @language-app/backend --prod deploy /app/deploy

# ── runner: minimal production image ───────────────────────────────────────
FROM node:22-alpine AS runner
WORKDIR /app
COPY --from=builder /app/deploy .
EXPOSE 3000
CMD ["node", "dist/index.js"]
