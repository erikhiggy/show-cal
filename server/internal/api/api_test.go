package api

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/erikhiggy/show-cal/server/internal/store"
	"github.com/erikhiggy/show-cal/server/internal/tvmaze"
)

type fakeStore struct {
	ranges [][2]string
}

func (f *fakeStore) CurrentUser(context.Context) (store.User, error) {
	return store.User{ID: "linds", Timezone: "America/New_York"}, nil
}
func (f *fakeStore) SubscribedShows(context.Context, string) ([]store.Show, error) {
	return []store.Show{{ID: "s1", TvmazeID: 7, Name: "Show"}}, nil
}
func (f *fakeStore) AllSubscribedShows(context.Context) ([]store.Show, error) { return nil, nil }
func (f *fakeStore) ShowByID(context.Context, string) (store.Show, error) {
	return store.Show{}, store.ErrNotFound
}
func (f *fakeStore) EpisodesInRange(_ context.Context, _ []string, from, to string) ([]store.EpisodeRow, error) {
	f.ranges = append(f.ranges, [2]string{from, to})
	return []store.EpisodeRow{{AirDate: from, Title: "ep", ShowName: "Show"}}, nil
}
func (f *fakeStore) UpsertShow(context.Context, store.ShowInput) (store.Show, error) {
	return store.Show{}, nil
}
func (f *fakeStore) Subscribe(context.Context, string, string) error   { return nil }
func (f *fakeStore) Unsubscribe(context.Context, string, string) error { return nil }

type fakeSyncer struct{ manyCalled bool }

func (f *fakeSyncer) SyncShow(context.Context, string, int) (int, error) { return 0, nil }
func (f *fakeSyncer) SyncMany(context.Context, []store.Show) (int, int) {
	f.manyCalled = true
	return 0, 0
}

type fakeSearcher struct{}

func (fakeSearcher) Search(context.Context, string) ([]tvmaze.SearchHit, error) { return nil, nil }

func newServer(secret string) (*Server, *fakeStore, *fakeSyncer) {
	st, sy := &fakeStore{}, &fakeSyncer{}
	s := New(st, sy, fakeSearcher{}, secret)
	s.now = func() time.Time { return time.Date(2026, 11, 10, 2, 30, 0, 0, time.UTC) }
	return s, st, sy
}

func TestCalendar(t *testing.T) {
	s, st, _ := newServer("x")
	rec := httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, httptest.NewRequest("GET", "/api/calendar?month=2026-12-01", nil))

	if rec.Code != 200 {
		t.Fatalf("status %d: %s", rec.Code, rec.Body)
	}
	var got calendarResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &got); err != nil {
		t.Fatal(err)
	}
	if got.Today != "2026-11-09" || got.Month != "2026-12-01" {
		t.Errorf("today=%s month=%s", got.Today, got.Month)
	}
	if len(st.ranges) != 2 || st.ranges[0] != [2]string{"2026-11-09", "2026-11-22"} ||
		st.ranges[1] != [2]string{"2026-12-01", "2026-12-31"} {
		t.Errorf("ranges = %v", st.ranges)
	}
	if len(got.AgendaEvents) != 1 || len(got.MonthEvents) != 1 {
		t.Errorf("events = %d/%d", len(got.AgendaEvents), len(got.MonthEvents))
	}
}

func TestCronAuth(t *testing.T) {
	cases := []struct {
		name, secret, header string
		want                 int
		syncs                bool
	}{
		{"valid", "s3cret", "Bearer s3cret", 200, true},
		{"wrong", "s3cret", "Bearer nope", 401, false},
		{"missing header", "s3cret", "", 401, false},
		{"unset secret never matches", "", "Bearer ", 401, false},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			s, _, sy := newServer(c.secret)
			req := httptest.NewRequest("GET", "/api/cron/sync", nil)
			if c.header != "" {
				req.Header.Set("Authorization", c.header)
			} else {
				req.Header.Del("Authorization")
			}
			rec := httptest.NewRecorder()
			s.Handler().ServeHTTP(rec, req)
			if rec.Code != c.want || sy.manyCalled != c.syncs {
				t.Errorf("status=%d synced=%v, want %d/%v", rec.Code, sy.manyCalled, c.want, c.syncs)
			}
		})
	}
}

func TestSyncShowNotFound(t *testing.T) {
	s, _, _ := newServer("x")
	rec := httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, httptest.NewRequest("POST", "/api/shows/nope/sync", nil))
	if rec.Code != http.StatusNotFound {
		t.Errorf("status %d, want 404", rec.Code)
	}
}

func TestSearchShortQueryReturnsEmptyArray(t *testing.T) {
	s, _, _ := newServer("x")
	rec := httptest.NewRecorder()
	s.Handler().ServeHTTP(rec, httptest.NewRequest("GET", "/api/search/shows?q=a", nil))
	if rec.Body.String() != "[]\n" {
		t.Errorf("body %q, want []", rec.Body)
	}
}
