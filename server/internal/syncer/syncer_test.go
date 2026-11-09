package syncer

import (
	"context"
	"testing"
	"time"

	"github.com/erikhiggy/show-cal/server/internal/store"
	"github.com/erikhiggy/show-cal/server/internal/tvmaze"
)

type fakeSource struct {
	show tvmaze.Show
	eps  []tvmaze.Episode
}

func (f fakeSource) Show(context.Context, int) (tvmaze.Show, error)          { return f.show, nil }
func (f fakeSource) Episodes(context.Context, int) ([]tvmaze.Episode, error) { return f.eps, nil }

type fakeSink struct {
	image string
	eps   []store.EpisodeInput
}

func (f *fakeSink) SetShowImage(_ context.Context, _ string, u string) error { f.image = u; return nil }
func (f *fakeSink) UpsertEpisodes(_ context.Context, e []store.EpisodeInput) error {
	f.eps = e
	return nil
}

func ptr[T any](v T) *T { return &v }

func TestSyncShow(t *testing.T) {
	src := fakeSource{
		show: tvmaze.Show{Image: &tvmaze.Image{Medium: "http://img"}, AverageRuntime: ptr(45)},
		eps: []tvmaze.Episode{
			{ID: 1, Name: "old", Season: 1, Number: ptr(1), Airdate: "2026-11-07"},                     // before cutoff
			{ID: 2, Name: "last night", Season: 1, Number: ptr(2), Airdate: "2026-11-08"},              // within 1-day buffer
			{ID: 3, Name: "tba", Season: 1, Number: ptr(3), Airdate: ""},                               // no date: skipped
			{ID: 4, Name: "later", Season: 1, Number: ptr(4), Airdate: "2026-11-20", Runtime: ptr(60)}, // own runtime wins
			{ID: 5, Name: "special", Season: 1, Number: nil, Airdate: "2026-11-21", Airstamp: ptr("")}, // null number
		},
	}
	sink := &fakeSink{}
	s := New(src, sink)
	s.now = func() time.Time { return time.Date(2026, 11, 9, 1, 0, 0, 0, time.UTC) } // cutoff = 2026-11-08

	total, err := s.SyncShow(context.Background(), "show1", 99)
	if err != nil {
		t.Fatal(err)
	}
	if total != 5 {
		t.Errorf("total = %d, want 5 (all episodes TVMaze reported)", total)
	}
	if sink.image != "http://img" {
		t.Errorf("image = %q", sink.image)
	}
	if len(sink.eps) != 3 {
		t.Fatalf("upserted %d, want 3: %+v", len(sink.eps), sink.eps)
	}
	if *sink.eps[0].Runtime != 45 {
		t.Errorf("ep 2 runtime = %d, want show fallback 45", *sink.eps[0].Runtime)
	}
	if *sink.eps[1].Runtime != 60 {
		t.Errorf("ep 4 runtime = %d, want its own 60", *sink.eps[1].Runtime)
	}
	if !sink.eps[2].IsSpecial || sink.eps[2].AirTime != nil {
		t.Errorf("ep 5 = %+v, want special with nil airTime", sink.eps[2])
	}
}
