// Package api is the HTTP layer. JSON field names match the old SvelteKit
// endpoints so the frontend can be swapped over without reshaping data.
package api

import (
	"context"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/erikhiggy/show-cal/server/internal/cal"
	"github.com/erikhiggy/show-cal/server/internal/store"
	"github.com/erikhiggy/show-cal/server/internal/tvmaze"
)

type Store interface {
	CurrentUser(ctx context.Context) (store.User, error)
	SubscribedShows(ctx context.Context, userID string) ([]store.Show, error)
	AllSubscribedShows(ctx context.Context) ([]store.Show, error)
	ShowByID(ctx context.Context, id string) (store.Show, error)
	EpisodesInRange(ctx context.Context, showIDs []string, from, to string) ([]store.EpisodeRow, error)
	UpsertShow(ctx context.Context, in store.ShowInput) (store.Show, error)
	Subscribe(ctx context.Context, userID, showID string) error
	Unsubscribe(ctx context.Context, userID, showID string) error
}

type Syncer interface {
	SyncShow(ctx context.Context, showID string, tvmazeID int) (int, error)
	SyncMany(ctx context.Context, shows []store.Show) (ok, failed int)
}

type Searcher interface {
	Search(ctx context.Context, q string) ([]tvmaze.SearchHit, error)
}

type Server struct {
	store      Store
	syncer     Syncer
	search     Searcher
	cronSecret string
	now        func() time.Time
}

func New(st Store, sy Syncer, se Searcher, cronSecret string) *Server {
	return &Server{store: st, syncer: sy, search: se, cronSecret: cronSecret, now: time.Now}
}

func (s *Server) Handler() http.Handler {
	mux := http.NewServeMux()
	// Not /healthz: Cloud Run's front end reserves that path and answers 404 itself.
	mux.HandleFunc("GET /api/health", func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
	})
	mux.HandleFunc("GET /api/calendar", s.calendar)
	mux.HandleFunc("GET /api/search/shows", s.searchShows)
	mux.HandleFunc("POST /api/subscriptions", s.subscribe)
	mux.HandleFunc("DELETE /api/subscriptions/{showId}", s.unsubscribe)
	mux.HandleFunc("POST /api/shows/{showId}/sync", s.syncShow)
	mux.HandleFunc("GET /api/cron/sync", s.cronSync)
	return recoverer(logger(mux))
}

// ---- calendar -------------------------------------------------------------

type showDTO struct {
	ID       string  `json:"id"`
	TvmazeID int     `json:"tvmazeId"`
	Name     string  `json:"name"`
	Status   string  `json:"status"`
	Network  *string `json:"network"`
	Platform *string `json:"platform"`
	ImageURL *string `json:"imageUrl"`
}

type eventDTO struct {
	Date     string  `json:"date"`
	Label    string  `json:"label"`
	AirTime  *string `json:"airTime"`
	Runtime  *int    `json:"runtime"`
	ShowID   string  `json:"showId"`
	ShowName string  `json:"showName"`
	ImageURL *string `json:"imageUrl"`
	Season   int     `json:"season"`
	Number   int     `json:"number"`
	TvmazeID int     `json:"tvmazeId"`
}

type calendarResponse struct {
	SubscribedShows    []showDTO  `json:"subscribedShows"`
	SubscribedTvmazeID []int      `json:"subscribedTvmazeIds"`
	AgendaEvents       []eventDTO `json:"agendaEvents"`
	MonthEvents        []eventDTO `json:"monthEvents"`
	Month              string     `json:"month"`
	Today              string     `json:"today"`
}

func (s *Server) calendar(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	user, err := s.currentUser(w, r)
	if err != nil {
		return
	}
	shows, err := s.store.SubscribedShows(ctx, user.ID)
	if err != nil {
		serverError(w, "load shows", err)
		return
	}

	win := cal.Compute(s.now(), user.Timezone, r.URL.Query().Get("month"))

	ids := make([]string, len(shows))
	showDTOs := make([]showDTO, len(shows))
	tvmazeIDs := make([]int, len(shows))
	for i, sh := range shows {
		ids[i] = sh.ID
		tvmazeIDs[i] = sh.TvmazeID
		showDTOs[i] = showDTO{sh.ID, sh.TvmazeID, sh.Name, sh.Status, sh.Network, sh.Platform, sh.ImageURL}
	}

	agenda, err := s.store.EpisodesInRange(ctx, ids, win.Today, win.AgendaEnd)
	if err != nil {
		serverError(w, "load agenda", err)
		return
	}
	month, err := s.store.EpisodesInRange(ctx, ids, win.MonthStart, win.MonthEnd)
	if err != nil {
		serverError(w, "load month", err)
		return
	}

	writeJSON(w, http.StatusOK, calendarResponse{
		SubscribedShows:    showDTOs,
		SubscribedTvmazeID: tvmazeIDs,
		AgendaEvents:       toEvents(agenda),
		MonthEvents:        toEvents(month),
		Month:              win.MonthStart,
		Today:              win.Today,
	})
}

func toEvents(rows []store.EpisodeRow) []eventDTO {
	out := make([]eventDTO, len(rows))
	for i, e := range rows {
		out[i] = eventDTO{e.AirDate, e.Title, e.AirTime, e.Runtime, e.ShowID, e.ShowName,
			e.ImageURL, e.Season, e.Number, e.TvmazeID}
	}
	return out
}

// ---- search ---------------------------------------------------------------

type searchResult struct {
	TvmazeID  int     `json:"tvmazeId"`
	Name      string  `json:"name"`
	Image     *string `json:"image"`
	Network   string  `json:"network"`
	Status    string  `json:"status"`
	Premiered *string `json:"premiered"`
}

func (s *Server) searchShows(w http.ResponseWriter, r *http.Request) {
	q := strings.TrimSpace(r.URL.Query().Get("q"))
	if len(q) < 2 {
		writeJSON(w, http.StatusOK, []searchResult{})
		return
	}
	hits, err := s.search.Search(r.Context(), q)
	if err != nil {
		slog.Error("search", "err", err)
		writeError(w, http.StatusBadGateway, "TVMaze search failed")
		return
	}
	out := make([]searchResult, len(hits))
	for i, h := range hits {
		sh := h.Show
		res := searchResult{TvmazeID: sh.ID, Name: sh.Name, Status: sh.Status,
			Premiered: sh.Premiered, Network: "Unknown"}
		if sh.Image != nil && sh.Image.Medium != "" {
			res.Image = &sh.Image.Medium
		}
		if sh.Network != nil && sh.Network.Name != "" {
			res.Network = sh.Network.Name
		} else if sh.WebChannel != nil && sh.WebChannel.Name != "" {
			res.Network = sh.WebChannel.Name
		}
		out[i] = res
	}
	writeJSON(w, http.StatusOK, out)
}

// ---- subscriptions --------------------------------------------------------

type subscribeRequest struct {
	TvmazeID int     `json:"tvmazeId"`
	Name     string  `json:"name"`
	Status   string  `json:"status"`
	Network  *string `json:"network"`
	ImageURL *string `json:"imageUrl"`
}

func (s *Server) subscribe(w http.ResponseWriter, r *http.Request) {
	var req subscribeRequest
	if err := decode(w, r, &req); err != nil || req.TvmazeID <= 0 || req.Name == "" {
		writeError(w, http.StatusBadRequest, "tvmazeId and name are required")
		return
	}
	user, err := s.currentUser(w, r)
	if err != nil {
		return
	}
	ctx := r.Context()
	show, err := s.store.UpsertShow(ctx, store.ShowInput{
		TvmazeID: req.TvmazeID, Name: req.Name, Status: req.Status,
		Network: req.Network, ImageURL: req.ImageURL,
	})
	if err != nil {
		serverError(w, "upsert show", err)
		return
	}
	if err := s.store.Subscribe(ctx, user.ID, show.ID); err != nil {
		serverError(w, "subscribe", err)
		return
	}
	if _, err := s.syncer.SyncShow(ctx, show.ID, show.TvmazeID); err != nil {
		// The subscription is saved; the nightly sync will fill episodes in.
		slog.Error("sync after subscribe", "show", show.Name, "err", err)
		writeError(w, http.StatusBadGateway, "subscribed, but episode sync failed")
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"success": true})
}

func (s *Server) unsubscribe(w http.ResponseWriter, r *http.Request) {
	user, err := s.currentUser(w, r)
	if err != nil {
		return
	}
	if err := s.store.Unsubscribe(r.Context(), user.ID, r.PathValue("showId")); err != nil {
		serverError(w, "unsubscribe", err)
		return
	}
	writeJSON(w, http.StatusOK, map[string]bool{"ok": true})
}

// ---- sync -----------------------------------------------------------------

func (s *Server) syncShow(w http.ResponseWriter, r *http.Request) {
	show, err := s.store.ShowByID(r.Context(), r.PathValue("showId"))
	if errors.Is(err, store.ErrNotFound) {
		writeError(w, http.StatusNotFound, "Show not found")
		return
	}
	if err != nil {
		serverError(w, "load show", err)
		return
	}
	n, err := s.syncer.SyncShow(r.Context(), show.ID, show.TvmazeID)
	if err != nil {
		slog.Error("sync", "show", show.Name, "err", err)
		writeError(w, http.StatusBadGateway, "episode sync failed")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"success": true, "episodesSynced": n})
}

func (s *Server) cronSync(w http.ResponseWriter, r *http.Request) {
	// Fail closed: an unset secret must not match "Bearer ".
	want := "Bearer " + s.cronSecret
	got := r.Header.Get("Authorization")
	if s.cronSecret == "" || subtle.ConstantTimeCompare([]byte(got), []byte(want)) != 1 {
		writeError(w, http.StatusUnauthorized, "Unauthorized")
		return
	}
	shows, err := s.store.AllSubscribedShows(r.Context())
	if err != nil {
		serverError(w, "list shows", err)
		return
	}
	ok, failed := s.syncer.SyncMany(r.Context(), shows)
	writeJSON(w, http.StatusOK, map[string]any{"success": true, "synced": ok, "failed": failed})
}

// ---- helpers --------------------------------------------------------------

// currentUser writes the error response itself and returns a non-nil error
// when the caller should stop.
func (s *Server) currentUser(w http.ResponseWriter, r *http.Request) (store.User, error) {
	u, err := s.store.CurrentUser(r.Context())
	if errors.Is(err, store.ErrNotFound) {
		writeError(w, http.StatusInternalServerError, "No user found. Seed a user first.")
		return u, err
	}
	if err != nil {
		serverError(w, "load user", err)
		return u, err
	}
	return u, nil
}

func decode(w http.ResponseWriter, r *http.Request, dst any) error {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	return json.NewDecoder(r.Body).Decode(dst)
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func serverError(w http.ResponseWriter, what string, err error) {
	slog.Error(what, "err", err)
	writeError(w, http.StatusInternalServerError, "internal error")
}

func logger(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		next.ServeHTTP(w, r)
		slog.Info("request", "method", r.Method, "path", r.URL.Path, "dur", time.Since(start))
	})
}

func recoverer(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if rec := recover(); rec != nil {
				slog.Error("panic", "value", rec, "path", r.URL.Path)
				writeError(w, http.StatusInternalServerError, "internal error")
			}
		}()
		next.ServeHTTP(w, r)
	})
}
