# Cutover: Go API on Cloud Run, React app on Vercel

Target architecture:

```
browser -> Vercel (static React app, web/)  --/api/* rewrite-->  Cloud Run (Go API, server/)  -->  Neon Postgres
                                                                        ^
                                      GitHub Actions cron (nightly) ----+   GET /api/cron/sync
```

The Neon database already exists (Vercel Marketplace integration, used by the SvelteKit app).
**The Go API uses the same database and schema, so there is no data migration**, and the old
and new apps can run side by side while you verify.

## Before you start

- [ ] Google Cloud project with billing enabled, and the `gcloud` CLI logged in.
- [ ] The Neon connection string. Use the **unpooled** URL (`DATABASE_URL_UNPOOLED` in the Vercel project's
  env): the API keeps a small pool of its own (`DB_MAX_CONNS`, default 4, x at most 2 instances).
- [ ] The Neon project's region. Pick a Cloud Run region close to it.

## 1. Deploy the API

```bash
PROJECT_ID=<your-project>   REGION=<region near Neon>
gcloud config set project "$PROJECT_ID"
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com

# Secrets (paste the Neon URL at the prompt; don't put it in shell history or a file in the repo)
read -rs NEON_URL && printf '%s' "$NEON_URL" | gcloud secrets create show-cal-database-url --data-file=- && unset NEON_URL
openssl rand -hex 32 | tr -d '\n' | gcloud secrets create show-cal-cron-secret --data-file=-

# Build from server/Dockerfile and deploy
gcloud run deploy show-cal-api --source server/ --region "$REGION" \
  --allow-unauthenticated \
  --min-instances 0 --max-instances 2 --concurrency 10 --timeout 60 --cpu 1 --memory 256Mi \
  --set-env-vars APP_ENV=production,DB_MAX_CONNS=4 \
  --set-secrets DATABASE_URL=show-cal-database-url:latest,CRON_SECRET=show-cal-cron-secret:latest
```

`APP_ENV=production` is required: without it the server refuses any non-local database (a guardrail).
If the deploy complains about secret access, grant the service's runtime account
`roles/secretmanager.secretAccessor` on both secrets.

Verify (read-only):

```bash
URL=$(gcloud run services describe show-cal-api --region "$REGION" --format 'value(status.url)')
TOK=$(gcloud auth print-identity-token)   # the service is private until you open it up
curl -s -H "Authorization: Bearer $TOK" "$URL/api/health"
curl -s -H "Authorization: Bearer $TOK" "$URL/api/calendar" | head -c 300
curl -s -o /dev/null -w '%{http_code}\n' "$URL/api/calendar"   # expect 403: private without a token
```

## 2. Point a React deployment at it

Create a **new** Vercel project from this repo with **Root Directory `web`** (framework: Vite), rather than
changing the existing `show-cal` project. The SvelteKit app then keeps working untouched until you're
happy, and rollback is just "keep using the old project".

`web/vercel.ts` does the rest: it proxies `/api/*` to the Cloud Run service (so the browser stays
same-origin, with no CORS), serves `index.html` for every other path (deep links), and opts API
responses out of edge caching. It reads the API's origin from an environment variable so the URL isn't
committed:

1. In the new project: **Settings -> Environment Variables**, add `API_ORIGIN` =
   `https://<your-service>.run.app` (just the origin; no path) for **Production, Preview and Development**.
2. Deploy. If `API_ORIGIN` is missing or isn't an `https://` URL, the build **fails** with a clear message
   instead of shipping a broken rewrite.

Check the preview deployment end to end (schedule, calendar, search, subscribe, remove) before promoting
it. Subscribe and Remove write to the production database.

## 3. Nightly sync

Vercel's cron only exists on the old project. Replace it with a scheduled GitHub Action that calls
`GET $URL/api/cron/sync` with `Authorization: Bearer <CRON_SECRET>`. Needs two repo secrets:
`API_URL` and `CRON_SECRET` (the same value stored in Secret Manager).

## 4. Things that change

- **Schema migrations no longer run on deploy.** The old project's `vercel-build` ran `prisma migrate deploy`.
  The new setup doesn't, so migrations need their own step (a CI job on `main`, or run it by hand) *before*
  deploying code that needs them. Prisma stays the schema owner; `sqlc.yaml` lists the migration files.
- **The API has no authentication** (single hardcoded user), and Cloud Run is public, so anyone with the URL
  can subscribe, unsubscribe or trigger syncs. The cron endpoint is the only protected route. Treat it like the
  current app, or add auth before sharing the URL.
- Cold starts: with `--min-instances 0` the first request after idle takes a moment (Cloud Run start plus
  waking Neon). Set `--min-instances 1` if that bothers you (small ongoing cost).

## 5. Rollback

Nothing is destroyed until you retire the old project: route traffic back to it (or promote its last
deployment) and delete the Cloud Run service if needed. Both apps use the same database and schema.
