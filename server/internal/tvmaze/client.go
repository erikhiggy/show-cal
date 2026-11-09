// Package tvmaze is a minimal client for the TVMaze public API.
package tvmaze

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"net/url"
	"time"
)

const defaultBase = "https://api.tvmaze.com"

type Client struct {
	base string
	http *http.Client
}

func New() *Client {
	return &Client{base: defaultBase, http: &http.Client{Timeout: 15 * time.Second}}
}

// NewWithBase is for tests.
func NewWithBase(base string, hc *http.Client) *Client {
	return &Client{base: base, http: hc}
}

type Image struct {
	Medium string `json:"medium"`
}

type Named struct {
	Name string `json:"name"`
}

type Show struct {
	ID             int     `json:"id"`
	Name           string  `json:"name"`
	Status         string  `json:"status"`
	Premiered      *string `json:"premiered"`
	Image          *Image  `json:"image"`
	Network        *Named  `json:"network"`
	WebChannel     *Named  `json:"webChannel"`
	Runtime        *int    `json:"runtime"`
	AverageRuntime *int    `json:"averageRuntime"`
}

type SearchHit struct {
	Show Show `json:"show"`
}

type Episode struct {
	ID       int     `json:"id"`
	Name     string  `json:"name"`
	Season   int     `json:"season"`
	Number   *int    `json:"number"` // null for some specials
	Airdate  string  `json:"airdate"`
	Airstamp *string `json:"airstamp"`
	Runtime  *int    `json:"runtime"`
}

func (c *Client) Search(ctx context.Context, q string) ([]SearchHit, error) {
	var out []SearchHit
	err := c.get(ctx, "/search/shows?q="+url.QueryEscape(q), &out)
	return out, err
}

func (c *Client) Show(ctx context.Context, tvmazeID int) (Show, error) {
	var out Show
	err := c.get(ctx, fmt.Sprintf("/shows/%d", tvmazeID), &out)
	return out, err
}

func (c *Client) Episodes(ctx context.Context, tvmazeID int) ([]Episode, error) {
	var out []Episode
	err := c.get(ctx, fmt.Sprintf("/shows/%d/episodes", tvmazeID), &out)
	return out, err
}

func (c *Client) get(ctx context.Context, path string, dst any) error {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, c.base+path, nil)
	if err != nil {
		return err
	}
	res, err := c.http.Do(req)
	if err != nil {
		return fmt.Errorf("tvmaze GET %s: %w", path, err)
	}
	defer res.Body.Close()
	if res.StatusCode != http.StatusOK {
		return fmt.Errorf("tvmaze GET %s: status %d", path, res.StatusCode)
	}
	return json.NewDecoder(res.Body).Decode(dst)
}
