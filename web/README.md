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

## Status

Ported from the Svelte app: app shell (sidebar / bottom nav) and the Schedule tab.
Calendar, Shows and Search are placeholders.
