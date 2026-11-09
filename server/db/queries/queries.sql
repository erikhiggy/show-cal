-- name: CurrentUser :one
SELECT id, name, timezone FROM "User" ORDER BY "createdAt" LIMIT 1;

-- name: SubscribedShows :many
SELECT s.*
FROM "Subscription" sub JOIN "Show" s ON s.id = sub."showId"
WHERE sub."userId" = $1
ORDER BY sub."createdAt";

-- name: AllSubscribedShows :many
SELECT s.*
FROM "Show" s
WHERE EXISTS (SELECT 1 FROM "Subscription" sub WHERE sub."showId" = s.id);

-- name: ShowByID :one
SELECT * FROM "Show" WHERE id = $1;

-- name: EpisodesInRange :many
SELECT e."tvmazeId", e."showId", e.season, e.number, e.title,
       e."airDate", e."airTime", e.runtime, s.name AS "showName", s."imageUrl"
FROM "Episode" e JOIN "Show" s ON s.id = e."showId"
WHERE e."showId" = ANY(@show_ids::text[])
  AND e."airDate" >= @from_date AND e."airDate" <= @to_date
ORDER BY e."airDate", e.season, e.number;

-- name: UpsertShow :one
-- Creates the show or, if it exists, refreshes its image. Prisma's @updatedAt
-- is client-side, so we set it ourselves (UTC, matching Prisma's timestamps).
INSERT INTO "Show" (id, "tvmazeId", name, status, network, "imageUrl", "updatedAt")
VALUES ($1, $2, $3, $4, $5, $6, now() AT TIME ZONE 'UTC')
ON CONFLICT ("tvmazeId") DO UPDATE
   SET "imageUrl" = COALESCE(EXCLUDED."imageUrl", "Show"."imageUrl"),
       "updatedAt" = now() AT TIME ZONE 'UTC'
RETURNING *;

-- name: SetShowImage :exec
UPDATE "Show" SET "imageUrl" = $2, "updatedAt" = now() AT TIME ZONE 'UTC' WHERE id = $1;

-- name: Subscribe :exec
INSERT INTO "Subscription" (id, "userId", "showId") VALUES ($1, $2, $3)
ON CONFLICT ("userId", "showId") DO NOTHING;

-- name: Unsubscribe :exec
DELETE FROM "Subscription" WHERE "userId" = $1 AND "showId" = $2;

-- name: UpsertEpisode :batchexec
INSERT INTO "Episode"
  (id, "tvmazeId", "showId", season, number, title, "airDate", "airTime", runtime, "isSpecial")
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
ON CONFLICT ("tvmazeId") DO UPDATE SET
  title = EXCLUDED.title, season = EXCLUDED.season, number = EXCLUDED.number,
  "airDate" = EXCLUDED."airDate", "airTime" = EXCLUDED."airTime", runtime = EXCLUDED.runtime;
