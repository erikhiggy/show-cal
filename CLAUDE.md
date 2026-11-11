# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This App Does

**show-cal** is a TV show calendar app. Users subscribe to shows (sourced from the TVMaze API), and the app displays upcoming episodes in a Schedule view or a Month calendar view. There is currently a single hardcoded user (no auth).

## Layout

| Path       | What                                                                                  |
| ---------- | ------------------------------------------------------------------------------------- |
| `server/`  | Go API (Cloud Run). See `server/README.md`.                                           |
| `web/`     | React + TypeScript frontend (Vite, Tailwind 4, TanStack Query; Vercel). See `web/README.md`. |
| `prisma/`  | Postgres schema and migrations. Prisma is used **only** for migrations now.            |
| `docs/`    | `cutover.md`: the Cloud Run + Vercel deployment runbook.                               |

The original SvelteKit app has been retired; its history is in git.

## Commands

```bash
# Database (root; requires Docker for db:up)
npm install
npm run db:up          # start Postgres container
npm run db:down        # stop container
npm run db:reset       # destroy volume and restart
npm run db:migrate     # create/apply Prisma migrations (dev)
npm run db:deploy      # apply pending migrations (prod/CI)
npm run db:seed        # seed the single user (prisma/seed.sql)
npm run db:studio      # open Prisma Studio

# API
cd server && go run ./cmd/api   # :8080
cd server && go test ./...

# Frontend
cd web && npm install && npm run dev   # proxies /api to :8080
cd web && npm run check && npm test
cd web && npm run gen:api              # after any change to server/openapi.yaml
```

## Environment

Requires a `.env` or `.env.local` at the repo root (read by both Prisma and the Go API) with:

```
DATABASE_URL=postgresql://showcal:showcal@localhost:5432/showcal_dev
```

The Go API refuses to start without `DATABASE_URL`, and rejects non-local hosts unless `APP_ENV=production`.

## Schema changes

Prisma owns the schema; the Go API queries it through sqlc. To change it:

1. Edit `prisma/schema.prisma`, then `npm run db:migrate` to create the migration.
2. Add the new migration file to `schema:` in `server/sqlc.yaml`, then `sqlc generate` in `server/`.
3. Update `server/openapi.yaml` if responses change, then `npm run gen:api` in `web/`.

Migrations do not run on deploy; run `npm run db:deploy` against production before deploying code that needs them.

## Key Data Models

```
User → Subscription → Show → Episode
```

- `Episode.airDate` is stored as a `String` (`YYYY-MM-DD`), not a `DateTime`.
- `Episode.airTime` stores the full ISO timestamp (`airstamp` from TVMaze).
- `Show.tvmazeId` is the external identifier used for all TVMaze API calls.
- The seed creates a user with id `'linds'`.
