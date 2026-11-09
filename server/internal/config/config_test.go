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
