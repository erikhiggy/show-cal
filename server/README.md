# show-cal Go API

Go port of the SvelteKit backend. It reads and writes the same Postgres tables
the Prisma migrations create; **Prisma remains the migration owner** for now.

## Run

```bash
npm run db:up                  # from the repo root
cd server && go run ./cmd/api  # listens on :8080
go test ./...
```

Config comes from the environment, falling back to `../.env.local` then `../.env`:

| Var | Notes |
| --- | --- |
| `DATABASE_URL` | Required. Prisma's `?schema=public` is accepted and stripped. Non-local hosts are refused unless `APP_ENV=production`. |
| `PORT` | Default `8080`. |
| `CRON_SECRET` | Bearer token for `GET /api/cron/sync`. Unset means the endpoint always returns 401. |

## Endpoints

| Method | Path | Replaces |
| --- | --- | --- |
| GET | `/api/calendar?month=YYYY-MM-DD` | `+page.server.ts` load |
| GET | `/api/search/shows?q=` | same |
| POST | `/api/subscriptions` | `POST /api/subscribe` |
| DELETE | `/api/subscriptions/{showId}` | `POST /api/unsubscribe` |
| POST | `/api/shows/{showId}/sync` | `POST /api/sync/show` |
| GET | `/api/cron/sync` | same |
| GET | `/healthz` | new |

## Layout

- `internal/cal` – date windows; "today" is computed in the user's timezone
- `internal/store` – pgx queries (quoted PascalCase tables, camelCase columns)
- `internal/syncer` – TVMaze to DB sync with bounded concurrency
- `internal/tvmaze` – API client
- `internal/api` – handlers; depend on small interfaces so tests need no DB
