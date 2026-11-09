package store

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// NewPool opens a pgx pool tuned for small serverless-style deployments
// (Cloud Run in front of Neon): few connections, none held while idle, and a
// generous connect timeout because a suspended Neon compute needs a moment to wake.
func NewPool(ctx context.Context, databaseURL string, maxConns int32) (*pgxpool.Pool, error) {
	cfg, err := poolConfig(databaseURL, maxConns)
	if err != nil {
		return nil, err
	}
	return pgxpool.NewWithConfig(ctx, cfg)
}

func poolConfig(databaseURL string, maxConns int32) (*pgxpool.Config, error) {
	cfg, err := pgxpool.ParseConfig(databaseURL)
	if err != nil {
		return nil, err
	}
	// Total connections = instances x maxConns, so keep it small: Cloud Run may run
	// several instances and the database has a connection limit.
	cfg.MaxConns = maxConns
	cfg.MinConns = 0
	// Neon suspends idle computes and drops their connections; don't hold stale ones.
	cfg.MaxConnIdleTime = 5 * time.Minute
	cfg.MaxConnLifetime = 30 * time.Minute
	cfg.HealthCheckPeriod = time.Minute
	cfg.ConnConfig.ConnectTimeout = 10 * time.Second
	return cfg, nil
}
