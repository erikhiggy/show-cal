package config

import "testing"

func TestNormalizeDatabaseURL(t *testing.T) {
	cases := []struct{ in, want string }{
		{"postgresql://u:p@localhost:5432/db?schema=public", "postgresql://u:p@localhost:5432/db"},
		{"postgresql://u:p@localhost:5432/db?schema=app", "postgresql://u:p@localhost:5432/db?search_path=app"},
		{"postgresql://u:p@localhost:5432/db?sslmode=disable&schema=public", "postgresql://u:p@localhost:5432/db?sslmode=disable"},
		{"postgresql://u:p@localhost:5432/db", "postgresql://u:p@localhost:5432/db"},
	}
	for _, c := range cases {
		got, err := normalizeDatabaseURL(c.in)
		if err != nil || got != c.want {
			t.Errorf("normalize(%q) = %q, %v; want %q", c.in, got, err, c.want)
		}
	}
}

func TestLoadDBMaxConns(t *testing.T) {
	t.Setenv("DATABASE_URL", "postgresql://u:p@localhost:5432/db")
	cases := []struct {
		env  string
		want int32
		err  bool
	}{
		{"", 4, false}, // default
		{"10", 10, false},
		{"0", 0, true},
		{"-3", 0, true},
		{"lots", 0, true},
	}
	for _, c := range cases {
		t.Setenv("DB_MAX_CONNS", c.env)
		cfg, err := Load()
		if (err != nil) != c.err || (!c.err && cfg.DBMaxConns != c.want) {
			t.Errorf("DB_MAX_CONNS=%q: got %d, %v; want %d (err=%v)", c.env, cfg.DBMaxConns, err, c.want, c.err)
		}
	}
}
