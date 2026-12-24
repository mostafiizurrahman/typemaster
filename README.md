# TypeMaster

TypeMaster is a guest-first typing learning platform. The repository keeps its React frontend and Express API in separate applications so each can be installed, started, and deployed independently.

## Phase 3 status

Phase 1 established the app foundation and guest session. Phase 2 added the typing engine, US QWERTY keyboard guide, eight-stage academy with 80 JSON lessons, lesson progress, assessment checks, and saved typing results. Phase 3 adds timed and word-count tests, quote/paragraph/custom/numbers/punctuation/mixed prompts, result analysis and history, and personalized practice built from saved key and bigram data.

## Requirements

- Node.js 20.19+ or 22.12+
- npm 10+
- PostgreSQL 14+

## Setup

1. Install dependencies from the repository root:

   ```bash
   npm install
   ```

2. Configure the API environment and create the database:

   ```bash
   cp backend/.env.example backend/.env
   createdb typemaster
   ```

   Edit `backend/.env` if your PostgreSQL username, password, host, or port differs.

3. Generate Prisma Client, create the local migration, and apply it:

   ```bash
   npm run db:generate --workspace @typemaster/backend
   npm run db:migrate --workspace @typemaster/backend
   npm run db:seed --workspace @typemaster/backend
   ```

4. Configure the frontend API URL if the API does not use its default:

   ```bash
   cp frontend/.env.example frontend/.env
   ```

## Run separately

Start the API in one terminal:

```bash
npm run dev --workspace @typemaster/backend
```

Start the frontend in another terminal:

```bash
npm run dev --workspace @typemaster/frontend
```

The frontend defaults to `http://localhost:5173`; the API defaults to `http://localhost:4000`.

## Verify

```bash
npm run build --workspace @typemaster/frontend
npm run build --workspace @typemaster/backend
npm test --workspace @typemaster/frontend
npm test --workspace @typemaster/backend
RUN_DB_INTEGRATION=1 DATABASE_URL='postgresql://postgres:postgres@localhost:5432/typemaster?schema=public' npm run test:integration --workspace @typemaster/backend
curl http://localhost:4000/api/v1/health
```

`/api/v1/health` checks the PostgreSQL connection and returns HTTP 500 through the centralized error response when the database is unavailable. Set `RUN_DB_INTEGRATION=1` for the persistence integration suite; it expects a migrated and seeded disposable PostgreSQL database.

## Guest privacy and recovery

The browser receives a cryptographically random, HttpOnly guest credential. The API stores only its SHA-256 hash. Guest records and progress are server-side, but Phase 1 does not include a cross-device recovery flow. Clearing the cookie or browser data can make a guest session inaccessible; later recovery/export work is described in the roadmap.

For a cross-site production frontend/API deployment, set `COOKIE_SAME_SITE=none`, use HTTPS for both services, and set `FRONTEND_ORIGIN` to the exact frontend origin. The API allows credentialed requests only from that configured origin.

## Project map

- `frontend/` — React, TypeScript, Vite, Tailwind CSS, shadcn/ui primitives, Router, and TanStack Query.
- `backend/` — Express, TypeScript, Zod, Prisma, PostgreSQL, guest session, and REST API.
- `backend/content/lessons/` — eight structured JSON files with ten lessons each.
- `frontend/src/features/typing/` — test setup, saved result analysis, and history.
- `frontend/src/features/practice/` — data-driven drill progression and custom practice.
- `docs/` — master SRS, API reference, database notes, and phase roadmap.

See [API documentation](docs/API-DOCUMENTATION.md), [database schema](docs/DATABASE-SCHEMA.md), and [development roadmap](docs/DEVELOPMENT-ROADMAP.md).
