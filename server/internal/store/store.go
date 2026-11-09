// Package store is the Postgres data layer. It reads and writes the tables
// created by the Prisma migrations (quoted PascalCase tables, camelCase
// columns); Prisma remains the migration owner during the transition.
package store

import (
	"context"
	"crypto/rand"
	"encoding/base32"
	"errors"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var ErrNotFound = errors.New("not found")

type Store struct{ pool *pgxpool.Pool }

func New(pool *pgxpool.Pool) *Store { return &Store{pool: pool} }

type User struct {
	ID, Name, Timezone string
}

type Show struct {
	ID       string
	TvmazeID int
	Name     string
	Status   string
	Network  *string
	Platform *string
	ImageURL *string
}

// EpisodeRow is an episode joined with its show's display fields.
type EpisodeRow struct {
	TvmazeID int
	ShowID   string
	Season   int
	Number   int
	Title    string
	AirDate  string
	AirTime  *string
	Runtime  *int
	ShowName string
	ImageURL *string
}

type EpisodeInput struct {
	TvmazeID  int
	ShowID    string
	Season    int
	Number    int
	Title     string
	AirDate   string
	AirTime   *string
	Runtime   *int
	IsSpecial bool
}

type ShowInput struct {
	TvmazeID int
	Name     string
	Status   string
	Network  *string
	ImageURL *string
}

// Prisma's cuid() default is client-side, so the DB has no id default and we
// must supply one. IDs are opaque text; any unique string works.
func newID() string {
	b := make([]byte, 15)
	_, _ = rand.Read(b)
	return "c" + strings.ToLower(base32.StdEncoding.WithPadding(base32.NoPadding).EncodeToString(b))
}

const showCols = `s.id, s."tvmazeId", s.name, s.status, s.network, s.platform, s."imageUrl"`

func scanShow(row pgx.Row) (Show, error) {
	var s Show
	err := row.Scan(&s.ID, &s.TvmazeID, &s.Name, &s.Status, &s.Network, &s.Platform, &s.ImageURL)
	if errors.Is(err, pgx.ErrNoRows) {
		return s, ErrNotFound
	}
	return s, err
}

// CurrentUser returns the single hardcoded user (no auth yet).
func (s *Store) CurrentUser(ctx context.Context) (User, error) {
	var u User
	err := s.pool.QueryRow(ctx,
		`SELECT id, name, timezone FROM "User" ORDER BY "createdAt" LIMIT 1`).
		Scan(&u.ID, &u.Name, &u.Timezone)
	if errors.Is(err, pgx.ErrNoRows) {
		return u, ErrNotFound
	}
	return u, err
}

func (s *Store) SubscribedShows(ctx context.Context, userID string) ([]Show, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT `+showCols+`
		FROM "Subscription" sub JOIN "Show" s ON s.id = sub."showId"
		WHERE sub."userId" = $1
		ORDER BY sub."createdAt"`, userID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Show{}
	for rows.Next() {
		sh, err := scanShow(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, sh)
	}
	return out, rows.Err()
}

// AllSubscribedShows lists every show with at least one subscriber (cron sync).
func (s *Store) AllSubscribedShows(ctx context.Context) ([]Show, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT `+showCols+` FROM "Show" s
		WHERE EXISTS (SELECT 1 FROM "Subscription" sub WHERE sub."showId" = s.id)`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Show{}
	for rows.Next() {
		sh, err := scanShow(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, sh)
	}
	return out, rows.Err()
}

func (s *Store) ShowByID(ctx context.Context, id string) (Show, error) {
	return scanShow(s.pool.QueryRow(ctx,
		`SELECT `+showCols+` FROM "Show" s WHERE s.id = $1`, id))
}

// EpisodesInRange returns episodes for the given shows with from <= airDate <= to
// (inclusive, YYYY-MM-DD strings compare correctly lexicographically).
func (s *Store) EpisodesInRange(ctx context.Context, showIDs []string, from, to string) ([]EpisodeRow, error) {
	if showIDs == nil {
		showIDs = []string{}
	}
	rows, err := s.pool.Query(ctx, `
		SELECT e."tvmazeId", e."showId", e.season, e.number, e.title,
		       e."airDate", e."airTime", e.runtime, s.name, s."imageUrl"
		FROM "Episode" e JOIN "Show" s ON s.id = e."showId"
		WHERE e."showId" = ANY($1) AND e."airDate" >= $2 AND e."airDate" <= $3
		ORDER BY e."airDate", e.season, e.number`, showIDs, from, to)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []EpisodeRow{}
	for rows.Next() {
		var r EpisodeRow
		if err := rows.Scan(&r.TvmazeID, &r.ShowID, &r.Season, &r.Number, &r.Title,
			&r.AirDate, &r.AirTime, &r.Runtime, &r.ShowName, &r.ImageURL); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

// UpsertShow creates the show or, if it exists, refreshes its image.
func (s *Store) UpsertShow(ctx context.Context, in ShowInput) (Show, error) {
	return scanShow(s.pool.QueryRow(ctx, `
		INSERT INTO "Show" (id, "tvmazeId", name, status, network, "imageUrl", "updatedAt")
		VALUES ($1, $2, $3, $4, $5, $6, now() AT TIME ZONE 'UTC')
		ON CONFLICT ("tvmazeId") DO UPDATE
		   SET "imageUrl" = COALESCE(EXCLUDED."imageUrl", "Show"."imageUrl"),
		       "updatedAt" = now() AT TIME ZONE 'UTC'
		RETURNING id, "tvmazeId", name, status, network, platform, "imageUrl"`,
		newID(), in.TvmazeID, in.Name, in.Status, in.Network, in.ImageURL))
}

func (s *Store) SetShowImage(ctx context.Context, showID, imageURL string) error {
	_, err := s.pool.Exec(ctx,
		`UPDATE "Show" SET "imageUrl" = $2, "updatedAt" = now() AT TIME ZONE 'UTC' WHERE id = $1`,
		showID, imageURL)
	return err
}

func (s *Store) Subscribe(ctx context.Context, userID, showID string) error {
	_, err := s.pool.Exec(ctx, `
		INSERT INTO "Subscription" (id, "userId", "showId") VALUES ($1, $2, $3)
		ON CONFLICT ("userId", "showId") DO NOTHING`, newID(), userID, showID)
	return err
}

func (s *Store) Unsubscribe(ctx context.Context, userID, showID string) error {
	_, err := s.pool.Exec(ctx,
		`DELETE FROM "Subscription" WHERE "userId" = $1 AND "showId" = $2`, userID, showID)
	return err
}

// UpsertEpisodes writes all episodes in one transaction and one round trip.
func (s *Store) UpsertEpisodes(ctx context.Context, eps []EpisodeInput) error {
	if len(eps) == 0 {
		return nil
	}
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx) //nolint:errcheck

	const q = `
		INSERT INTO "Episode"
		  (id, "tvmazeId", "showId", season, number, title, "airDate", "airTime", runtime, "isSpecial")
		VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
		ON CONFLICT ("tvmazeId") DO UPDATE SET
		  title = EXCLUDED.title, season = EXCLUDED.season, number = EXCLUDED.number,
		  "airDate" = EXCLUDED."airDate", "airTime" = EXCLUDED."airTime", runtime = EXCLUDED.runtime`

	batch := &pgx.Batch{}
	for _, e := range eps {
		batch.Queue(q, newID(), e.TvmazeID, e.ShowID, e.Season, e.Number, e.Title,
			e.AirDate, e.AirTime, e.Runtime, e.IsSpecial)
	}
	br := tx.SendBatch(ctx, batch)
	for range eps {
		if _, err := br.Exec(); err != nil {
			br.Close()
			return err
		}
	}
	if err := br.Close(); err != nil {
		return err
	}
	return tx.Commit(ctx)
}
