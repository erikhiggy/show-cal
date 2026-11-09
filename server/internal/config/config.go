// Package config loads runtime configuration from the environment.
package config

import (
	"bufio"
	"errors"
	"fmt"
	"net"
	"net/url"
	"os"
	"strings"
)

type Config struct {
	DatabaseURL string
	Port        string
	CronSecret  string
	Production  bool
}

// Load reads .env.local then .env (first one found wins per key; real
// environment variables always win) and validates the result.
func Load(envFiles ...string) (Config, error) {
	for _, f := range envFiles {
		loadEnvFile(f)
	}

	c := Config{
		DatabaseURL: os.Getenv("DATABASE_URL"),
		Port:        os.Getenv("PORT"),
		CronSecret:  os.Getenv("CRON_SECRET"),
		Production:  os.Getenv("APP_ENV") == "production",
	}
	if c.Port == "" {
		c.Port = "8080"
	}
	if c.DatabaseURL == "" {
		return c, errors.New("DATABASE_URL is not set")
	}
	if !c.Production {
		if err := requireLocalDB(c.DatabaseURL); err != nil {
			return c, err
		}
	}
	norm, err := normalizeDatabaseURL(c.DatabaseURL)
	if err != nil {
		return c, err
	}
	c.DatabaseURL = norm
	return c, nil
}

// normalizeDatabaseURL strips Prisma-only query params. Prisma URLs carry
// ?schema=public, which pgx would forward to Postgres as an (invalid) runtime
// setting. A non-public schema is translated to search_path instead.
func normalizeDatabaseURL(raw string) (string, error) {
	u, err := url.Parse(raw)
	if err != nil {
		return "", fmt.Errorf("invalid DATABASE_URL: %w", err)
	}
	q := u.Query()
	if schema := q.Get("schema"); schema != "" {
		q.Del("schema")
		if schema != "public" {
			q.Set("search_path", schema)
		}
	}
	u.RawQuery = q.Encode()
	return u.String(), nil
}

// requireLocalDB is a guardrail against pointing a dev server at a real DB.
// It checks the parsed hostname, not a substring of the whole URL.
func requireLocalDB(raw string) error {
	u, err := url.Parse(raw)
	if err != nil {
		return fmt.Errorf("invalid DATABASE_URL: %w", err)
	}
	host := u.Hostname()
	if host == "localhost" || net.ParseIP(host).IsLoopback() {
		return nil
	}
	return fmt.Errorf("refusing to run against non-local DATABASE_URL host %q (set APP_ENV=production to override)", host)
}

func loadEnvFile(path string) {
	f, err := os.Open(path)
	if err != nil {
		return
	}
	defer f.Close()

	sc := bufio.NewScanner(f)
	for sc.Scan() {
		line := strings.TrimSpace(sc.Text())
		if line == "" || strings.HasPrefix(line, "#") {
			continue
		}
		k, v, ok := strings.Cut(line, "=")
		if !ok {
			continue
		}
		k = strings.TrimSpace(k)
		v = strings.Trim(strings.TrimSpace(v), `"'`)
		if _, set := os.LookupEnv(k); !set {
			os.Setenv(k, v)
		}
	}
}
