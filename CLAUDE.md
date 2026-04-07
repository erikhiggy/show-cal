# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What This App Does

**show-cal** is a TV show calendar app. Users subscribe to shows (sourced from the TVMaze API), and the app displays upcoming episodes in either an Agenda view (next 14 days) or a Month calendar view. There is currently a single hardcoded user (no auth).

## Commands

```bash
# Development
npm run dev

# Type checking
npm run check

# Lint + format check
npm run lint

# Format
npm run format

# Database (requires Docker)
npm run db:up          # start Postgres container
npm run db:down        # stop container
npm run db:reset       # destroy volume and restart
npm run db:migrate     # run Prisma migrations (dev)
npm run db:seed        # seed the single user
npm run db:studio      # open Prisma Studio

# Production build (also runs prisma generate + migrate deploy)
npm run vercel-build
```

## Environment

Requires a `.env` or `.env.local` with:

```
DATABASE_URL=postgresql://showcal:showcal@localhost:5432/showcal_dev
```

The DB client (`src/lib/server/db.ts`) will refuse to start if `DATABASE_URL` is not set, and in non-production it rejects any non-localhost URL as a safety guardrail.

## Architecture

**Framework:** SvelteKit 2 with Svelte 5 (runes syntax — `$state`, `$derived`, `$props`). Tailwind CSS 4 + Flowbite Svelte for UI components.

**Database:** PostgreSQL via Prisma ORM. The Prisma client is generated into `src/lib/generated/prisma/` (not the default `node_modules` location). Always import from `$lib/generated/prisma/client`, not from `@prisma/client`.

**Data flow:**

- `src/routes/+page.server.ts` — single load function that fetches the user's subscribed shows plus two episode sets: `monthEvents` (current month) and `agendaEvents` (next 14 days). The `?month=YYYY-MM-DD` query param controls the active month.
- `src/routes/+page.svelte` — top-level page; toggles between `<AgendaList>` and `<CalendarGrid>` views.
- API routes handle subscribe/unsubscribe/sync as POST endpoints under `src/routes/api/`.

**TVMaze integration** (`src/lib/server/tvmaze.ts`):

- `searchShows(query)` — used by the ShowSearch component
- `getShowEpisodes(tvmazeId)` — used by `syncShowEpisodes`

**Episode sync** (`src/lib/server/syncShow.ts`): `syncShowEpisodes(showId, tvmazeId)` fetches all episodes from TVMaze and upserts only future episodes (skips anything before today).

**Single-user MVP:** All queries use `prisma.user.findFirst()` — there is no session or auth layer. The seed creates a user with id `'linds'`.

## Key Data Models

```
User → Subscription → Show → Episode
```

- `Episode.airDate` is stored as a `String` (`YYYY-MM-DD`), not a `DateTime`.
- `Episode.airTime` stores the full ISO timestamp (`airstamp` from TVMaze).
- `Show.tvmazeId` is the external identifier used for all TVMaze API calls.
