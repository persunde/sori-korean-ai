# AI Language Learner — Korean

An AI-powered Korean language learning app. Chat with an AI tutor, translate, improve your writing, or drill vocabulary with flashcards — all calibrated to your level.

## Stack

| Layer    | Technology                                              |
| -------- | ------------------------------------------------------- |
| Monorepo | pnpm workspaces + Turborepo                             |
| Mobile   | Expo 52, React Native, Expo Router v4, NativeWind v4    |
| Backend  | Hono (Node.js), Vercel AI SDK v4, OpenAI / Anthropic    |
| Database | PostgreSQL via Supabase, Drizzle ORM                    |
| Auth     | Supabase (email/password + Google OAuth)                |
| Shared   | `@language-app/shared` — Zod schemas + TypeScript types |

## Repository structure

```
language-app/
├── apps/
│   ├── backend/          # Hono API — AI streaming, chat CRUD, auth
│   └── mobile/           # Expo React Native app
└── packages/
    └── shared/           # Zod schemas and TypeScript types (used by both apps)
```

---

## Prerequisites

- [Node.js](https://nodejs.org) 20+
- [pnpm](https://pnpm.io) 9+ — `npm install -g pnpm`
- [Expo CLI](https://docs.expo.dev/more/expo-cli/) — `npm install -g expo`
- A [Supabase](https://supabase.com) project
- An [OpenAI](https://platform.openai.com) API key (and optionally an [Anthropic](https://console.anthropic.com) key)

---

## Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Build the shared package

The backend and mobile both depend on `@language-app/shared`. It must be compiled before anything else runs.

```bash
pnpm --filter @language-app/shared build
```

### 3. Configure the backend

Copy the example env file and fill in your values:

```bash
cp apps/backend/.env.example apps/backend/.env
```

| Variable               | Where to find it                                                                                                          |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`         | Supabase Dashboard → Settings → Database → **Connection String** (use the direct connection on port 5432, not the pooler) |
| `SUPABASE_JWT_SECRET`  | Supabase Dashboard → Settings → API → **JWT Secret**                                                                      |
| `SUPABASE_PROJECT_URL` | Supabase Dashboard → Settings → API → **Project URL**                                                                     |
| `OPENAI_API_KEY`       | [platform.openai.com/api-keys](https://platform.openai.com/api-keys)                                                      |
| `ANTHROPIC_API_KEY`    | [console.anthropic.com](https://console.anthropic.com) (optional)                                                         |
| `PORT`                 | Defaults to `3000`                                                                                                        |

### 4. Run database migrations and seed data

```bash
# Generate SQL migration files from the Drizzle schema
pnpm --filter @language-app/backend db:generate

# Apply migrations to your Supabase database
pnpm --filter @language-app/backend db:migrate

# Seed vocabulary and grammar reference data for all 6 levels
pnpm --filter @language-app/backend db:seed
```

### 5. Configure the mobile app

```bash
cp apps/mobile/.env.local.example apps/mobile/.env.local
```

| Variable                           | Where to find it                                                                                                                     |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `EXPO_PUBLIC_SUPABASE_URL`         | Supabase Dashboard → Settings → API → **Project URL**                                                                                |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY`    | Supabase Dashboard → Settings → API → **anon / public** key                                                                          |
| `EXPO_PUBLIC_BACKEND_URL`          | `http://localhost:3000` for local dev. Use your machine's LAN IP (e.g. `http://192.168.1.x:3000`) when testing on a physical device. |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google Cloud Console → Credentials → OAuth 2.0 Client ID (Web)                                                                       |

#### Supabase Auth configuration

In the Supabase Dashboard → Authentication → Providers:

- **Email** — enable and configure as needed
- **Google** — enable, paste your Google OAuth client credentials, and add the redirect URL `languageapp://` to your Google Cloud Console OAuth client's authorised redirect URIs

#### App assets

Expo requires image assets before you can start the app. Place the following in `apps/mobile/assets/`:

| File                | Size                              |
| ------------------- | --------------------------------- |
| `icon.png`          | 1024×1024                         |
| `splash.png`        | 1284×2778 (or any portrait ratio) |
| `adaptive-icon.png` | 1024×1024                         |
| `favicon.png`       | 48×48                             |

#### Google Sign-In (iOS)

Update `apps/mobile/app.json` — replace the `iosUrlScheme` placeholder with your actual reversed iOS client ID from the Google Cloud Console:

```json
[
  "@react-native-google-signin/google-signin",
  {
    "iosUrlScheme": "com.googleusercontent.apps.YOUR_IOS_CLIENT_ID"
  }
]
```

---

## Running locally

Start both the backend and the mobile dev server in one command from the repo root:

```bash
pnpm dev
```

Or start them individually:

```bash
# Backend only (http://localhost:3000)
pnpm --filter @language-app/backend dev

# Mobile only
pnpm --filter @language-app/mobile dev
```

The mobile app opens in the Expo Go client. Press `i` for iOS simulator, `a` for Android emulator, or scan the QR code with your phone.

### Useful backend scripts

```bash
# Open Drizzle Studio (visual DB browser)
pnpm --filter @language-app/backend db:studio

# Re-generate migrations after schema changes
pnpm --filter @language-app/backend db:generate

# Re-apply migrations
pnpm --filter @language-app/backend db:migrate
```

---

## Type checking

```bash
# Check all packages at once
pnpm typecheck

# Check a single package
pnpm --filter @language-app/backend typecheck
pnpm --filter @language-app/mobile typecheck
```

---

## Deployment

### Backend

The backend is a standard Node.js HTTP server. Any platform that runs Node.js works.

#### Railway (recommended)

1. Push the repo to GitHub.
2. Create a new project in [Railway](https://railway.app) and connect the repo.
3. Set the **root directory** to `apps/backend` and the **start command** to `node dist/index.js`.
4. Add a build command: `pnpm --filter @language-app/shared build && pnpm --filter @language-app/backend build`.
5. Add all environment variables from `apps/backend/.env.example` in the Railway dashboard.
6. Railway provides a public URL — set this as `EXPO_PUBLIC_BACKEND_URL` in your mobile build.

#### Fly.io

Add a `apps/backend/Dockerfile`:

```dockerfile
FROM node:20-alpine AS base
RUN npm install -g pnpm

WORKDIR /app
COPY package.json pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY packages/shared/package.json ./packages/shared/
COPY apps/backend/package.json ./apps/backend/

RUN pnpm install --frozen-lockfile

COPY packages/shared/ ./packages/shared/
COPY apps/backend/ ./apps/backend/

RUN pnpm --filter @language-app/shared build
RUN pnpm --filter @language-app/backend build

WORKDIR /app/apps/backend
EXPOSE 3000
CMD ["node", "dist/index.js"]
```

Then deploy:

```bash
cd apps/backend
fly launch
fly secrets set DATABASE_URL=... SUPABASE_JWT_SECRET=... OPENAI_API_KEY=...
fly deploy
```

#### Environment variables in production

Set the same variables as in `.env.example`. Do **not** commit `.env` files. In production, `DATABASE_URL` should use the **pooler** connection string (port 6543) for better connection management.

---

### Mobile

Mobile builds use [EAS Build](https://docs.expo.dev/build/introduction/) (Expo's cloud build service).

#### One-time EAS setup

```bash
# Install EAS CLI
npm install -g eas-cli

# Log in and configure
eas login
cd apps/mobile
eas build:configure
```

This creates an `eas.json` file. Commit it to the repo.

#### Set EAS secrets

```bash
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value "https://xxxx.supabase.co"
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "eyJ..."
eas secret:create --scope project --name EXPO_PUBLIC_BACKEND_URL --value "https://your-backend.railway.app"
eas secret:create --scope project --name EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID --value "xxxx.apps.googleusercontent.com"
```

#### Build

```bash
cd apps/mobile

# iOS (requires Apple Developer account)
eas build --platform ios

# Android
eas build --platform android

# Both
eas build --platform all
```

#### Submit to app stores

```bash
eas submit --platform ios
eas submit --platform android
```

#### Over-the-air updates (no store review)

For JS-only changes, use EAS Update to push instantly to existing installs:

```bash
eas update --branch production --message "Fix chat scroll behaviour"
```

---

## Database migrations in production

Run migrations against your production database before deploying a new backend version:

```bash
DATABASE_URL="postgresql://..." pnpm --filter @language-app/backend db:migrate
```

Or add it as a pre-deploy step in your CI/CD pipeline.

---

## Adding a new AI provider

The backend's streaming route ([apps/backend/src/routes/stream.ts](apps/backend/src/routes/stream.ts)) uses `openai("gpt-4o")` by default. To switch or add providers:

```typescript
import { anthropic } from '@ai-sdk/anthropic';

// Replace or conditionally select:
const model = useAnthropic ? anthropic('claude-opus-4-7') : openai('gpt-4o');
```

The `ANTHROPIC_API_KEY` env var is already wired up in `src/env.ts`.
