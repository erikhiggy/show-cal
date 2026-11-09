package cal

import (
	"testing"
	"time"
)

func TestComputeUsesUserTimezoneNotUTC(t *testing.T) {
	// 02:30 UTC on Nov 10 is still the evening of Nov 9 in New York.
	// "Tonight's" episodes (Nov 9) must still be inside the agenda window.
	now := time.Date(2026, 11, 10, 2, 30, 0, 0, time.UTC)
	w := Compute(now, "America/New_York", "")

	if w.Today != "2026-11-09" {
		t.Errorf("Today = %s, want 2026-11-09", w.Today)
	}
	if w.AgendaEnd != "2026-11-22" {
		t.Errorf("AgendaEnd = %s, want 2026-11-22", w.AgendaEnd)
	}
	if w.MonthStart != "2026-11-01" || w.MonthEnd != "2026-11-30" {
		t.Errorf("month = %s..%s", w.MonthStart, w.MonthEnd)
	}
}

func TestComputeMonthParam(t *testing.T) {
	now := time.Date(2026, 11, 9, 12, 0, 0, 0, time.UTC)
	cases := []struct{ in, start, end string }{
		{"2026-02-17", "2026-02-01", "2026-02-28"},
		{"2028-02", "2028-02-01", "2028-02-29"}, // leap year
		{"2026-12-01", "2026-12-01", "2026-12-31"},
		{"garbage", "2026-11-01", "2026-11-30"},
		{"", "2026-11-01", "2026-11-30"},
	}
	for _, c := range cases {
		w := Compute(now, "America/New_York", c.in)
		if w.MonthStart != c.start || w.MonthEnd != c.end {
			t.Errorf("month=%q got %s..%s, want %s..%s", c.in, w.MonthStart, w.MonthEnd, c.start, c.end)
		}
	}
}

func TestComputeInvalidTimezoneFallsBack(t *testing.T) {
	now := time.Date(2026, 11, 10, 2, 30, 0, 0, time.UTC)
	if w := Compute(now, "Not/AZone", ""); w.Today != "2026-11-09" {
		t.Errorf("Today = %s, want fallback to America/New_York (2026-11-09)", w.Today)
	}
}
