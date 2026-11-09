// Package store is the Postgres data layer. It wraps the sqlc-generated
// queries in internal/db (SQL lives in db/queries/queries.sql; regenerate with
// `sqlc generate`). The tables are created by the Prisma migrations, which
// remain the schema source of truth during the transition.
package store

import (
	"context"
	"crypto/rand"
	"encoding/base32"
	"errors"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/erikhiggy/show-cal/server/internal/db"
)

var ErrNotFound = errors.New("not found")

type Store struct {
	pool *pgxpool.Pool
	q    *db.Queries
}

func New(pool *pgxpool.Pool) *Store { return &Store{pool: pool, q: db.New(pool)} }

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

func showFrom(s db.Show) Show {
	return Show{ID: s.ID, TvmazeID: s.TvmazeId, Name: s.Name, Status: s.Status,
		Network: s.Network, Platform: s.Platform, ImageURL: s.ImageUrl}
}

func showsFrom(rows []db.Show) []Show {
	out := make([]Show, len(rows))
	for i, r := range rows {
		out[i] = showFrom(r)
	}
	return out
}

func notFound(err error) error {
	if errors.Is(err, pgx.ErrNoRows) {
		return ErrNotFound
	}
	return err
}

// CurrentUser returns the single hardcoded user (no auth yet).
func (s *Store) CurrentUser(ctx context.Context) (User, error) {
	u, err := s.q.CurrentUser(ctx)
	if err != nil {
		return User{}, notFound(err)
	}
	return User{ID: u.ID, Name: u.Name, Timezone: u.Timezone}, nil
}

func (s *Store) SubscribedShows(ctx context.Context, userID string) ([]Show, error) {
	rows, err := s.q.SubscribedShows(ctx, userID)
	return showsFrom(rows), err
}

// AllSubscribedShows lists every show with at least one subscriber (cron sync).
func (s *Store) AllSubscribedShows(ctx context.Context) ([]Show, error) {
	rows, err := s.q.AllSubscribedShows(ctx)
	return showsFrom(rows), err
}

func (s *Store) ShowByID(ctx context.Context, id string) (Show, error) {
	r, err := s.q.ShowByID(ctx, id)
	if err != nil {
		return Show{}, notFound(err)
	}
	return showFrom(r), nil
}

// EpisodesInRange returns episodes for the given shows with from <= airDate <= to
// (inclusive, YYYY-MM-DD strings compare correctly lexicographically).
func (s *Store) EpisodesInRange(ctx context.Context, showIDs []string, from, to string) ([]EpisodeRow, error) {
	if showIDs == nil {
		showIDs = []string{}
	}
	rows, err := s.q.EpisodesInRange(ctx, db.EpisodesInRangeParams{ShowIds: showIDs, FromDate: from, ToDate: to})
	if err != nil {
		return nil, err
	}
	out := make([]EpisodeRow, len(rows))
	for i, r := range rows {
		out[i] = EpisodeRow{TvmazeID: r.TvmazeId, ShowID: r.ShowId, Season: r.Season, Number: r.Number,
			Title: r.Title, AirDate: r.AirDate, AirTime: r.AirTime, Runtime: r.Runtime,
			ShowName: r.ShowName, ImageURL: r.ImageUrl}
	}
	return out, nil
}

// UpsertShow creates the show or, if it exists, refreshes its image.
func (s *Store) UpsertShow(ctx context.Context, in ShowInput) (Show, error) {
	r, err := s.q.UpsertShow(ctx, db.UpsertShowParams{ID: newID(), TvmazeId: in.TvmazeID,
		Name: in.Name, Status: in.Status, Network: in.Network, ImageUrl: in.ImageURL})
	if err != nil {
		return Show{}, err
	}
	return showFrom(r), nil
}

func (s *Store) SetShowImage(ctx context.Context, showID, imageURL string) error {
	return s.q.SetShowImage(ctx, db.SetShowImageParams{ID: showID, ImageUrl: &imageURL})
}

func (s *Store) Subscribe(ctx context.Context, userID, showID string) error {
	return s.q.Subscribe(ctx, db.SubscribeParams{ID: newID(), UserId: userID, ShowId: showID})
}

func (s *Store) Unsubscribe(ctx context.Context, userID, showID string) error {
	return s.q.Unsubscribe(ctx, db.UnsubscribeParams{UserId: userID, ShowId: showID})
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

	params := make([]db.UpsertEpisodeParams, len(eps))
	for i, e := range eps {
		params[i] = db.UpsertEpisodeParams{ID: newID(), TvmazeId: e.TvmazeID, ShowId: e.ShowID,
			Season: e.Season, Number: e.Number, Title: e.Title, AirDate: e.AirDate,
			AirTime: e.AirTime, Runtime: e.Runtime, IsSpecial: e.IsSpecial}
	}

	var firstErr error
	br := s.q.WithTx(tx).UpsertEpisode(ctx, params)
	br.Exec(func(_ int, err error) {
		if err != nil && firstErr == nil {
			firstErr = err
		}
	})
	if err := br.Close(); err != nil && firstErr == nil {
		firstErr = err
	}
	if firstErr != nil {
		return firstErr
	}
	return tx.Commit(ctx)
}
