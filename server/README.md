# show-cal Go API

Go API for show-cal (it replaced the original SvelteKit backend). It reads and writes the Postgres tables
the Prisma migrations create; **Prisma remains the migration owner** for now.

## Run

```bash
npm run db:up                  # from the repo root
cd server && go run ./cmd/api  # listens on :8080
go test ./...                  # Postgres tests skip unless TEST_DATABASE_URL is set
```

### Postgres integration tests

`internal/store` tests the SQL against a real database. Use a scratch DB whose name
contains `test` (the tests `TRUNCATE` every table and refuse anything else):

```bash
PG=postgresql://showcal:showcal@localhost:5432
psql $PG/postgres -c 'create database showcal_test'
for f in ../prisma/migrations/*/migration.sql; do psql $PG/showcal_test -v ON_ERROR_STOP=1 -q -f "$f"; done
TEST_DATABASE_URL=$PG/showcal_test go test ./...
```

CI (`.github/workflows/go.yml`) does the same against a Postgres service container, plus
`gofmt`, `go vet`, `-race`, and `sqlc diff`. There the tests fail rather than skip if the
database is missing, so a misconfigured job can't go green without testing anything.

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
| GET | `/api/health` | new (`/healthz` is reserved by Cloud Run) |

## Deploying

`Dockerfile` builds a ~12 MB distroless, non-root image (`docker build -t show-cal-api server/`).
Config is by environment: `DATABASE_URL`, `CRON_SECRET`, `APP_ENV=production` (required for any non-local
database), `DB_MAX_CONNS` (default 4, per instance), `PORT` (injected by Cloud Run). See
[`docs/cutover.md`](../docs/cutover.md) for the Cloud Run + Vercel runbook.

## OpenAPI spec

`openapi.yaml` is the contract for the React frontend (OpenAPI 3.0.3, hand-written).
`internal/api/contract_test.go` runs every endpoint through the real handlers and
validates each request and response against it, and fails if the spec documents
an unrouted operation. Response schemas forbid extra properties, so **any
response field you add in Go must be added to the spec** or `go test` fails.

Generate frontend types with e.g. `npx openapi-typescript server/openapi.yaml -o web/src/api/schema.d.ts`.

## Changing SQL (sqlc)

Queries live in `db/queries/queries.sql`; `internal/db/` is generated and
committed. Install once with `brew install sqlc`, then:

```bash
sqlc generate   # after editing queries or adding a Prisma migration
sqlc vet        # type-check the SQL against the schema
sqlc diff       # fails if internal/db is stale (good CI check)
```

sqlc reads the schema from Prisma's migration files. It doesn't recurse into
Prisma's per-migration folders, so **add each new migration to `schema:` in
`sqlc.yaml`**, otherwise queries on new columns fail to generate.

## Layout

- `internal/cal` – date windows; "today" is computed in the user's timezone
- `internal/db` – sqlc-generated query code (do not edit)
- `internal/store` – thin wrapper over `internal/db`; the type the API layer sees
- `internal/syncer` – TVMaze to DB sync with bounded concurrency
- `internal/tvmaze` – API client
- `internal/api` – handlers; depend on small interfaces so tests need no DB
