package store_test

import (
	"context"
	"errors"
	"net/url"
	"os"
	"strings"
	"testing"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/erikhiggy/show-cal/server/internal/store"
)

// Integration tests for the SQL in db/queries/queries.sql against real Postgres.
//
// They need a database with the Prisma migrations applied:
//
//	TEST_DATABASE_URL=postgresql://showcal:showcal@localhost:5432/showcal_test go test ./internal/store/
//
// They skip when the variable is unset (and fail if CI is set). They TRUNCATE every table, so they
// refuse to run unless the database name contains "test".

func ptr[T any](v T) *T { return &v }

func connect(t *testing.T) (*store.Store, *pgxpool.Pool) {
	t.Helper()
	raw := os.Getenv("TEST_DATABASE_URL")
	if raw == "" {
		// CI sets CI=true. A skip there would turn a missing database into a
		// silently green build, so fail instead.
		if os.Getenv("CI") != "" {
			t.Fatal("TEST_DATABASE_URL must be set in CI")
		}
		t.Skip("TEST_DATABASE_URL not set; skipping Postgres integration tests")
	}
	u, err := url.Parse(raw)
	if err != nil {
		t.Fatal(err)
	}
	if name := strings.TrimPrefix(u.Path, "/"); !strings.Contains(name, "test") {
		t.Fatalf("refusing to truncate database %q: its name must contain \"test\"", name)
	}

	ctx := context.Background()
	pool, err := pgxpool.New(ctx, raw)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(pool.Close)
	if _, err := pool.Exec(ctx, `TRUNCATE "Episode", "Subscription", "Show", "User" CASCADE`); err != nil {
		t.Fatalf("truncate (are the Prisma migrations applied?): %v", err)
	}
	return store.New(pool), pool
}

func count(t *testing.T, pool *pgxpool.Pool, query string, args ...any) int {
	t.Helper()
	var n int
	if err := pool.QueryRow(context.Background(), query, args...).Scan(&n); err != nil {
		t.Fatal(err)
	}
	return n
}

func TestCurrentUser(t *testing.T) {
	st, pool := connect(t)
	ctx := context.Background()

	if _, err := st.CurrentUser(ctx); !errors.Is(err, store.ErrNotFound) {
		t.Fatalf("no users: err = %v, want ErrNotFound", err)
	}

	if _, err := pool.Exec(ctx, `INSERT INTO "User" (id, name, timezone) VALUES ('u1', 'Tester', 'America/New_York')`); err != nil {
		t.Fatal(err)
	}
	u, err := st.CurrentUser(ctx)
	if err != nil || u.ID != "u1" || u.Timezone != "America/New_York" {
		t.Fatalf("got %+v, %v", u, err)
	}
}

func TestUpsertShow(t *testing.T) {
	st, pool := connect(t)
	ctx := context.Background()

	first, err := st.UpsertShow(ctx, store.ShowInput{
		TvmazeID: 100, Name: "Show", Status: "Running", Network: ptr("HBO"), ImageURL: ptr("http://a"),
	})
	if err != nil {
		t.Fatal(err)
	}
	if first.ID == "" || first.Name != "Show" || *first.Network != "HBO" || *first.ImageURL != "http://a" {
		t.Fatalf("created = %+v", first)
	}
	if n := count(t, pool, `SELECT count(*) FROM "Show" WHERE id = $1 AND "updatedAt" IS NOT NULL`, first.ID); n != 1 {
		t.Error("updatedAt must be set (Prisma has no DB default for it)")
	}

	// Re-subscribing with no image must not clobber the stored one, and must not
	// create a second row or change the name.
	again, err := st.UpsertShow(ctx, store.ShowInput{TvmazeID: 100, Name: "Ignored", Status: "Ended"})
	if err != nil {
		t.Fatal(err)
	}
	if again.ID != first.ID || again.Name != "Show" || *again.ImageURL != "http://a" {
		t.Errorf("upsert without image = %+v, want same id/name and the old image", again)
	}

	// A new image replaces the old one.
	updated, _ := st.UpsertShow(ctx, store.ShowInput{TvmazeID: 100, Name: "Show", ImageURL: ptr("http://b")})
	if *updated.ImageURL != "http://b" {
		t.Errorf("image = %q, want http://b", *updated.ImageURL)
	}
	if n := count(t, pool, `SELECT count(*) FROM "Show"`); n != 1 {
		t.Errorf("%d show rows, want 1", n)
	}

	if err := st.SetShowImage(ctx, first.ID, "http://c"); err != nil {
		t.Fatal(err)
	}
	got, err := st.ShowByID(ctx, first.ID)
	if err != nil || *got.ImageURL != "http://c" {
		t.Errorf("ShowByID = %+v, %v", got, err)
	}
	if _, err := st.ShowByID(ctx, "nope"); !errors.Is(err, store.ErrNotFound) {
		t.Errorf("missing show: err = %v, want ErrNotFound", err)
	}
}

func TestSubscriptions(t *testing.T) {
	st, pool := connect(t)
	ctx := context.Background()
	if _, err := pool.Exec(ctx, `INSERT INTO "User" (id, name, timezone) VALUES ('u1', 'T', 'UTC')`); err != nil {
		t.Fatal(err)
	}
	a, _ := st.UpsertShow(ctx, store.ShowInput{TvmazeID: 1, Name: "A"})
	b, _ := st.UpsertShow(ctx, store.ShowInput{TvmazeID: 2, Name: "B"}) // never subscribed

	for i := 0; i < 2; i++ { // idempotent
		if err := st.Subscribe(ctx, "u1", a.ID); err != nil {
			t.Fatalf("subscribe #%d: %v", i+1, err)
		}
	}
	if n := count(t, pool, `SELECT count(*) FROM "Subscription"`); n != 1 {
		t.Errorf("%d subscription rows after subscribing twice, want 1", n)
	}

	mine, err := st.SubscribedShows(ctx, "u1")
	if err != nil || len(mine) != 1 || mine[0].ID != a.ID {
		t.Fatalf("SubscribedShows = %+v, %v", mine, err)
	}
	if other, _ := st.SubscribedShows(ctx, "someone-else"); len(other) != 0 {
		t.Errorf("another user sees %d shows, want 0", len(other))
	}
	all, _ := st.AllSubscribedShows(ctx)
	if len(all) != 1 || all[0].ID != a.ID {
		t.Errorf("AllSubscribedShows = %+v, want only show A (B has no subscribers)", all)
	}

	for i := 0; i < 2; i++ { // idempotent
		if err := st.Unsubscribe(ctx, "u1", a.ID); err != nil {
			t.Fatalf("unsubscribe #%d: %v", i+1, err)
		}
	}
	if mine, _ := st.SubscribedShows(ctx, "u1"); len(mine) != 0 {
		t.Errorf("still subscribed to %d shows", len(mine))
	}
	if all, _ := st.AllSubscribedShows(ctx); len(all) != 0 {
		t.Errorf("AllSubscribedShows = %d, want 0", len(all))
	}
	// Unsubscribing keeps the show row (same as the old TS behaviour).
	if _, err := st.ShowByID(ctx, a.ID); err != nil {
		t.Errorf("show A should survive unsubscribe: %v", err)
	}
	_ = b
}

func TestEpisodes(t *testing.T) {
	st, pool := connect(t)
	ctx := context.Background()
	a, _ := st.UpsertShow(ctx, store.ShowInput{TvmazeID: 1, Name: "A"})
	b, _ := st.UpsertShow(ctx, store.ShowInput{TvmazeID: 2, Name: "B"})

	ep := func(id int, showID string, season, number int, date, title string) store.EpisodeInput {
		return store.EpisodeInput{TvmazeID: id, ShowID: showID, Season: season, Number: number,
			Title: title, AirDate: date}
	}
	e3 := ep(13, a.ID, 1, 3, "2026-11-12", "third")
	e3.AirTime, e3.Runtime = ptr("2026-11-13T01:00:00+00:00"), ptr(60)

	eps := []store.EpisodeInput{
		ep(12, a.ID, 1, 2, "2026-11-10", "second"), // inserted out of order on purpose
		ep(11, a.ID, 1, 1, "2026-11-10", "first"),
		e3,
		ep(14, a.ID, 1, 4, "2026-11-20", "outside the range"),
		ep(21, b.ID, 1, 1, "2026-11-11", "other show"),
	}
	if err := st.UpsertEpisodes(ctx, eps); err != nil {
		t.Fatal(err)
	}

	rows, err := st.EpisodesInRange(ctx, []string{a.ID}, "2026-11-10", "2026-11-12")
	if err != nil {
		t.Fatal(err)
	}
	var titles []string
	for _, r := range rows {
		titles = append(titles, r.Title)
	}
	if got := strings.Join(titles, ","); got != "first,second,third" {
		t.Errorf("titles = %q, want first,second,third (inclusive bounds, ordered by date/season/number, only show A)", got)
	}
	if rows[0].AirTime != nil || rows[0].Runtime != nil {
		t.Errorf("nullable airTime/runtime should round-trip as nil: %+v", rows[0])
	}
	if rows[2].AirTime == nil || *rows[2].AirTime != "2026-11-13T01:00:00+00:00" || *rows[2].Runtime != 60 {
		t.Errorf("airTime/runtime lost: %+v", rows[2])
	}
	if rows[0].ShowName != "A" {
		t.Errorf("ShowName = %q, want the joined show's name", rows[0].ShowName)
	}

	if rows, err := st.EpisodesInRange(ctx, []string{}, "2026-01-01", "2027-01-01"); err != nil || len(rows) != 0 {
		t.Errorf("empty show list: %d rows, %v", len(rows), err)
	}
	if rows, err := st.EpisodesInRange(ctx, nil, "2026-01-01", "2027-01-01"); err != nil || len(rows) != 0 {
		t.Errorf("nil show list: %d rows, %v", len(rows), err)
	}

	// Re-upserting the same TVMaze ids (the nightly sync) updates in place.
	changed := ep(11, a.ID, 1, 1, "2026-11-11", "first (retitled)")
	changed.Runtime = ptr(45)
	if err := st.UpsertEpisodes(ctx, []store.EpisodeInput{changed}); err != nil {
		t.Fatal(err)
	}
	if n := count(t, pool, `SELECT count(*) FROM "Episode"`); n != len(eps) {
		t.Errorf("%d episode rows after re-sync, want %d (no duplicates)", n, len(eps))
	}
	var title, date string
	var runtime *int
	if err := pool.QueryRow(ctx, `SELECT title, "airDate", runtime FROM "Episode" WHERE "tvmazeId" = 11`).
		Scan(&title, &date, &runtime); err != nil {
		t.Fatal(err)
	}
	if title != "first (retitled)" || date != "2026-11-11" || runtime == nil || *runtime != 45 {
		t.Errorf("not updated in place: %q %q %v", title, date, runtime)
	}

	if err := st.UpsertEpisodes(ctx, nil); err != nil {
		t.Errorf("empty batch should be a no-op: %v", err)
	}
}

// A failure partway through a sync must not leave a partial batch behind.
func TestUpsertEpisodesIsAtomic(t *testing.T) {
	st, pool := connect(t)
	ctx := context.Background()
	a, _ := st.UpsertShow(ctx, store.ShowInput{TvmazeID: 1, Name: "A"})

	err := st.UpsertEpisodes(ctx, []store.EpisodeInput{
		{TvmazeID: 1, ShowID: a.ID, Season: 1, Number: 1, Title: "valid", AirDate: "2026-11-10"},
		{TvmazeID: 2, ShowID: "no-such-show", Season: 1, Number: 2, Title: "violates FK", AirDate: "2026-11-10"},
	})
	if err == nil {
		t.Fatal("expected a foreign-key error")
	}
	if n := count(t, pool, `SELECT count(*) FROM "Episode"`); n != 0 {
		t.Errorf("%d episodes persisted from a failed batch, want 0 (transaction should roll back)", n)
	}
}
