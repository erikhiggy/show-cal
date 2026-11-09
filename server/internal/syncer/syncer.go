// Package syncer pulls episodes from TVMaze into the database.
package syncer

import (
	"context"
	"log/slog"
	"sync"
	"time"

	"github.com/erikhiggy/show-cal/server/internal/store"
	"github.com/erikhiggy/show-cal/server/internal/tvmaze"
)

type Source interface {
	Show(ctx context.Context, tvmazeID int) (tvmaze.Show, error)
	Episodes(ctx context.Context, tvmazeID int) ([]tvmaze.Episode, error)
}

type Sink interface {
	SetShowImage(ctx context.Context, showID, imageURL string) error
	UpsertEpisodes(ctx context.Context, eps []store.EpisodeInput) error
}

type Syncer struct {
	src  Source
	sink Sink
	now  func() time.Time
}

func New(src Source, sink Sink) *Syncer {
	return &Syncer{src: src, sink: sink, now: time.Now}
}

// maxConcurrent keeps SyncMany well under TVMaze's rate limit
// (~20 requests / 10s / IP; each show costs 2 requests).
const maxConcurrent = 3

// SyncShow upserts a show's upcoming episodes and returns how many episodes
// TVMaze reported in total (matching the old TypeScript behaviour).
func (s *Syncer) SyncShow(ctx context.Context, showID string, tvmazeID int) (int, error) {
	var (
		show    tvmaze.Show
		eps     []tvmaze.Episode
		showErr error
		epsErr  error
		wg      sync.WaitGroup
	)
	wg.Add(2)
	go func() { defer wg.Done(); show, showErr = s.src.Show(ctx, tvmazeID) }()
	go func() { defer wg.Done(); eps, epsErr = s.src.Episodes(ctx, tvmazeID) }()
	wg.Wait()
	if showErr != nil {
		return 0, showErr
	}
	if epsErr != nil {
		return 0, epsErr
	}

	if show.Image != nil && show.Image.Medium != "" {
		if err := s.sink.SetShowImage(ctx, showID, show.Image.Medium); err != nil {
			return 0, err
		}
	}

	// Episodes often lack a runtime until close to air; fall back to the show's.
	showRuntime := show.Runtime
	if showRuntime == nil {
		showRuntime = show.AverageRuntime
	}

	// The server runs in UTC, which can be a day ahead of the user. Keep a
	// one-day buffer so an episode airing tonight (local time) isn't skipped.
	cutoff := s.now().UTC().AddDate(0, 0, -1).Format("2006-01-02")

	inputs := make([]store.EpisodeInput, 0, len(eps))
	for _, ep := range eps {
		// TBA episodes have no airdate; the old code stored them with "".
		if ep.Airdate == "" || ep.Airdate < cutoff {
			continue
		}
		number := 0
		if ep.Number != nil {
			number = *ep.Number
		}
		runtime := ep.Runtime
		if runtime == nil {
			runtime = showRuntime
		}
		var airTime *string
		if ep.Airstamp != nil && *ep.Airstamp != "" {
			airTime = ep.Airstamp
		}
		inputs = append(inputs, store.EpisodeInput{
			TvmazeID:  ep.ID,
			ShowID:    showID,
			Season:    ep.Season,
			Number:    number,
			Title:     ep.Name,
			AirDate:   ep.Airdate,
			AirTime:   airTime,
			Runtime:   runtime,
			IsSpecial: number == 0,
		})
	}

	if err := s.sink.UpsertEpisodes(ctx, inputs); err != nil {
		return 0, err
	}
	return len(eps), nil
}

// SyncMany syncs shows with bounded concurrency and reports successes/failures.
func (s *Syncer) SyncMany(ctx context.Context, shows []store.Show) (ok, failed int) {
	var (
		mu  sync.Mutex
		wg  sync.WaitGroup
		sem = make(chan struct{}, maxConcurrent)
	)
	for _, sh := range shows {
		wg.Add(1)
		sem <- struct{}{}
		go func() {
			defer wg.Done()
			defer func() { <-sem }()
			_, err := s.SyncShow(ctx, sh.ID, sh.TvmazeID)
			mu.Lock()
			defer mu.Unlock()
			if err != nil {
				slog.Error("sync failed", "show", sh.Name, "tvmazeId", sh.TvmazeID, "err", err)
				failed++
			} else {
				ok++
			}
		}()
	}
	wg.Wait()
	return ok, failed
}
