package store

import (
	"testing"
	"time"
)

func TestPoolConfigAcceptsNeonStyleURL(t *testing.T) {
	// The shape of a Neon pooled connection string: pooler host, TLS required, channel binding.
	const neon = "postgresql://user:pa%24%24@ep-cool-123456-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require&channel_binding=require"

	cfg, err := poolConfig(neon, 4)
	if err != nil {
		t.Fatalf("a Neon-style URL must parse: %v", err)
	}
	if cfg.MaxConns != 4 || cfg.MinConns != 0 {
		t.Errorf("conns = %d..%d, want 0..4", cfg.MinConns, cfg.MaxConns)
	}
	if cfg.ConnConfig.TLSConfig == nil {
		t.Error("sslmode=require must enable TLS")
	}
	if cfg.ConnConfig.Host != "ep-cool-123456-pooler.us-east-2.aws.neon.tech" || cfg.ConnConfig.Password != "pa$$" {
		t.Errorf("host/password not parsed: %q / %q", cfg.ConnConfig.Host, cfg.ConnConfig.Password)
	}
	if cfg.ConnConfig.ConnectTimeout < 5*time.Second {
		t.Errorf("ConnectTimeout = %v, want enough for a Neon cold start", cfg.ConnConfig.ConnectTimeout)
	}
	if cfg.MaxConnIdleTime > 10*time.Minute {
		t.Errorf("MaxConnIdleTime = %v; idle connections to a suspended compute go stale", cfg.MaxConnIdleTime)
	}
}

func TestPoolConfigRejectsGarbage(t *testing.T) {
	if _, err := poolConfig("not a url ://", 4); err == nil {
		t.Error("expected an error for an invalid URL")
	}
}
