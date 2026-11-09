package api

import (
	"context"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/getkin/kin-openapi/openapi3"
	"github.com/getkin/kin-openapi/openapi3filter"
	"github.com/getkin/kin-openapi/routers"
	"github.com/getkin/kin-openapi/routers/legacy"

	"github.com/erikhiggy/show-cal/server/internal/store"
	"github.com/erikhiggy/show-cal/server/internal/tvmaze"
)

// These tests run the real handlers and validate each request and response
// against openapi.yaml, so the spec (and the TS types generated from it)
// cannot drift from the code. Response schemas forbid extra properties, so a
// field added in Go but missing from the spec fails here.

func loadSpec(t *testing.T) routers.Router {
	t.Helper()
	doc, err := openapi3.NewLoader().LoadFromFile("../../openapi.yaml")
	if err != nil {
		t.Fatalf("load spec: %v", err)
	}
	if err := doc.Validate(context.Background()); err != nil {
		t.Fatalf("spec is not valid OpenAPI: %v", err)
	}
	r, err := legacy.NewRouter(doc)
	if err != nil {
		t.Fatal(err)
	}
	return r
}

// searcher returning one fully populated and one sparse (all-null) hit.
type contractSearcher struct{ err error }

func (c contractSearcher) Search(context.Context, string) ([]tvmaze.SearchHit, error) {
	if c.err != nil {
		return nil, c.err
	}
	premiered := "2022-02-18"
	return []tvmaze.SearchHit{
		{Show: tvmaze.Show{ID: 44933, Name: "Severance", Status: "Running", Premiered: &premiered,
			Image: &tvmaze.Image{Medium: "http://img"}, Network: &tvmaze.Named{Name: "Apple TV"}}},
		{Show: tvmaze.Show{ID: 1, Name: "Sparse", Status: "Ended"}},
	}, nil
}

// contractStore returns nullable fields both set and unset.
type contractStore struct{ fakeStore }

func (contractStore) SubscribedShows(context.Context, string) ([]store.Show, error) {
	net, img := "HBO", "http://img"
	return []store.Show{
		{ID: "a", TvmazeID: 1, Name: "Full", Status: "Running", Network: &net, ImageURL: &img},
		{ID: "b", TvmazeID: 2, Name: "Sparse", Status: "Ended"},
	}, nil
}

func (contractStore) EpisodesInRange(context.Context, []string, string, string) ([]store.EpisodeRow, error) {
	air, rt, img := "2026-11-12T01:00:00+00:00", 60, "http://img"
	return []store.EpisodeRow{
		{TvmazeID: 9, ShowID: "a", Season: 1, Number: 2, Title: "Full", AirDate: "2026-11-11",
			AirTime: &air, Runtime: &rt, ShowName: "Full", ImageURL: &img},
		{TvmazeID: 10, ShowID: "b", Season: 1, Number: 0, Title: "Sparse", AirDate: "2026-11-12", ShowName: "Sparse"},
	}, nil
}

func (contractStore) ShowByID(_ context.Context, id string) (store.Show, error) {
	if id == "missing" {
		return store.Show{}, store.ErrNotFound
	}
	return store.Show{ID: id, TvmazeID: 5, Name: "X"}, nil
}

func TestContract(t *testing.T) {
	router := loadSpec(t)

	cases := []struct {
		name, method, path, body, auth, secret string
		search                                 Searcher
		want                                   int
	}{
		{name: "calendar", method: "GET", path: "/api/calendar", want: 200},
		{name: "calendar with month", method: "GET", path: "/api/calendar?month=2026-12-01", want: 200},
		{name: "calendar with YYYY-MM", method: "GET", path: "/api/calendar?month=2026-12", want: 200},
		{name: "search", method: "GET", path: "/api/search/shows?q=severance", want: 200},
		{name: "search short query", method: "GET", path: "/api/search/shows?q=a", want: 200},
		{name: "search upstream failure", method: "GET", path: "/api/search/shows?q=zz",
			search: contractSearcher{err: context.DeadlineExceeded}, want: 502},
		{name: "subscribe", method: "POST", path: "/api/subscriptions",
			body: `{"tvmazeId":44933,"name":"Severance","status":"Running","network":null,"imageUrl":"http://x"}`, want: 200},
		{name: "subscribe minimal", method: "POST", path: "/api/subscriptions",
			body: `{"tvmazeId":1,"name":"A"}`, want: 200},
		{name: "unsubscribe", method: "DELETE", path: "/api/subscriptions/abc", want: 200},
		{name: "sync", method: "POST", path: "/api/shows/abc/sync", want: 200},
		{name: "sync not found", method: "POST", path: "/api/shows/missing/sync", want: 404},
		{name: "cron ok", method: "GET", path: "/api/cron/sync", auth: "Bearer s3cret", secret: "s3cret", want: 200},
		{name: "cron unauthorized", method: "GET", path: "/api/cron/sync", auth: "Bearer nope", secret: "s3cret", want: 401},
		{name: "cron no secret configured", method: "GET", path: "/api/cron/sync", auth: "Bearer ", want: 401},
		{name: "health", method: "GET", path: "/api/health", want: 200},
	}

	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			var searcher Searcher = contractSearcher{}
			if c.search != nil {
				searcher = c.search
			}
			srv := New(&contractStore{}, &fakeSyncer{}, searcher, c.secret)
			srv.now = func() time.Time { return time.Date(2026, 11, 10, 2, 30, 0, 0, time.UTC) }

			body := strings.NewReader(c.body)
			req := httptest.NewRequest(c.method, "http://localhost:8080"+c.path, body)
			if c.body != "" {
				req.Header.Set("Content-Type", "application/json")
			}
			if c.auth != "" {
				req.Header.Set("Authorization", c.auth)
			}

			route, params, err := router.FindRoute(req)
			if err != nil {
				t.Fatalf("route not in spec: %v", err)
			}
			reqIn := &openapi3filter.RequestValidationInput{
				Request: req, PathParams: params, Route: route,
				Options: &openapi3filter.Options{AuthenticationFunc: openapi3filter.NoopAuthenticationFunc},
			}
			if err := openapi3filter.ValidateRequest(context.Background(), reqIn); err != nil {
				t.Fatalf("request violates spec: %v", err)
			}

			rec := httptest.NewRecorder()
			srv.Handler().ServeHTTP(rec, req)
			if rec.Code != c.want {
				t.Fatalf("status %d, want %d: %s", rec.Code, c.want, rec.Body)
			}

			resIn := &openapi3filter.ResponseValidationInput{
				RequestValidationInput: reqIn,
				Status:                 rec.Code,
				Header:                 rec.Header(),
				Options:                &openapi3filter.Options{IncludeResponseStatus: true},
			}
			resIn.SetBodyBytes(rec.Body.Bytes())
			if err := openapi3filter.ValidateResponse(context.Background(), resIn); err != nil {
				t.Errorf("response violates spec: %v\nbody: %s", err, rec.Body)
			}
		})
	}
}

// Every documented operation must have a handler: catches spec-only endpoints.
func TestSpecOperationsAreRouted(t *testing.T) {
	doc, err := openapi3.NewLoader().LoadFromFile("../../openapi.yaml")
	if err != nil {
		t.Fatal(err)
	}
	srv, _, _ := newServer("x")
	h := srv.Handler()
	for path, item := range doc.Paths.Map() {
		for method := range item.Operations() {
			p := strings.NewReplacer("{showId}", "abc").Replace(path)
			rec := httptest.NewRecorder()
			h.ServeHTTP(rec, httptest.NewRequest(method, p, strings.NewReader("{}")))
			// The mux's own 404/405 are plain text; handler responses are JSON.
			isJSON := strings.HasPrefix(rec.Header().Get("Content-Type"), "application/json")
			if (rec.Code == http.StatusNotFound || rec.Code == http.StatusMethodNotAllowed) && !isJSON {
				t.Errorf("%s %s is in the spec but not routed (status %d)", method, path, rec.Code)
			}
		}
	}
}
