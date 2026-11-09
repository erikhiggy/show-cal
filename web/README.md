# show-cal web

React + TypeScript frontend (Vite, Tailwind 4, TanStack Query) for the Go API in `../server`.

```bash
# terminal 1
cd server && go run ./cmd/api      # :8080
# terminal 2
cd web && npm install && npm run dev
```

Vite proxies `/api` to `localhost:8080`, so the browser sees one origin (no CORS).

## API types

`src/api/schema.d.ts` is generated from `../server/openapi.yaml`. Regenerate after any
spec change and commit the result:

```bash
npm run gen:api
```

`src/api/client.ts` wraps it with `openapi-fetch`, so every call is typed from the spec
(paths, query params, response shapes). `src/api/hooks.ts` holds the TanStack Query hooks.

Needs TypeScript 5.x: `openapi-typescript@7` doesn't work with TypeScript 7.

## Deploying (Vercel)

`vercel.ts` configures the deployment: `/api/*` is proxied to the Go API (Cloud Run) and everything else
falls back to `index.html`. Set `API_ORIGIN` (e.g. `https://<service>.run.app`) in the Vercel project's
environment variables; the build fails without it. See [`docs/cutover.md`](../docs/cutover.md).

## CI

`.github/workflows/web.yml` runs `npm ci`, type-check, tests and build. It also re-runs
`npm run gen:api` and fails if `src/api/schema.d.ts` differs from what's committed, so the
types can't drift from `server/openapi.yaml`.

## Status

All four tabs are ported from the Svelte app: Schedule, Calendar (month grid, day sheet,
`?month=` in the URL), Shows (list, remove, sync all) and Search (debounced TVMaze search,
subscribe). Writes go through TanStack Query mutations that refresh every cached calendar.

```bash
npm test   # Vitest: calendar math, concurrency limiter, API error handling
```

### Gotcha: check `response.ok`, not `if (error)`

`openapi-fetch` sets `error` to the raw response body, which is an empty (falsy) string for
an empty error body such as a proxy 502 when the backend is down. Always go through
`unwrap()` in `src/api/unwrap.ts`, which checks `response.ok`.

### Navigation

Exactly one nav is rendered, chosen by `useMediaQuery(DESKTOP_QUERY)` (Tailwind's `md`, 768px):

- **Phone:** bottom tab bar with Schedule, Calendar, Shows, Search.
- **Desktop:** sidebar (shows list, Remove, Sync) plus a top tab bar with Schedule, Calendar, Search.
  There is no Shows tab on desktop; if the window is widened while it is selected, Schedule is shown
  (and Shows returns if it is narrowed again).

Tabs follow the ARIA tabs pattern: arrow keys / Home / End move between them and only the selected
tab is in the tab order. The Search box autofocuses when opened by click or tap, but not when reached
with the arrow keys (it would otherwise trap keyboard users off the tab list).

To check the phone layout from desktop Chrome, load the app in a 430px-wide `<iframe>`: media queries
use the iframe's width.
