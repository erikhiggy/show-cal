// Command api serves the show-cal HTTP API.
//
//	cd server && go run ./cmd/api
//
// Reads DATABASE_URL (and optionally PORT, CRON_SECRET, APP_ENV) from the
// environment, falling back to ../.env.local and ../.env.
package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
	_ "time/tzdata" // user timezones must resolve even on minimal images

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/erikhiggy/show-cal/server/internal/api"
	"github.com/erikhiggy/show-cal/server/internal/config"
	"github.com/erikhiggy/show-cal/server/internal/store"
	"github.com/erikhiggy/show-cal/server/internal/syncer"
	"github.com/erikhiggy/show-cal/server/internal/tvmaze"
)

func main() {
	if err := run(); err != nil {
		slog.Error("fatal", "err", err)
		os.Exit(1)
	}
}

func run() error {
	cfg, err := config.Load("../.env.local", "../.env")
	if err != nil {
		return err
	}

	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := pgxpool.New(ctx, cfg.DatabaseURL)
	if err != nil {
		return err
	}
	defer pool.Close()
	if err := pool.Ping(ctx); err != nil {
		return err
	}

	st := store.New(pool)
	tv := tvmaze.New()
	srv := api.New(st, syncer.New(tv, st), tv, cfg.CronSecret)

	httpSrv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           srv.Handler(),
		ReadHeaderTimeout: 5 * time.Second,
		// Subscribing triggers a TVMaze sync inside the request, so be generous.
		WriteTimeout: 60 * time.Second,
	}

	go func() {
		<-ctx.Done()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		_ = httpSrv.Shutdown(shutdownCtx)
	}()

	slog.Info("listening", "addr", httpSrv.Addr)
	if err := httpSrv.ListenAndServe(); !errors.Is(err, http.ErrServerClosed) {
		return err
	}
	return nil
}
