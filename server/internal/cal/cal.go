// Package cal computes the date windows the calendar endpoint queries.
//
// "Today" must be evaluated in the user's timezone, not the server's (UTC);
// otherwise tonight's episodes vanish once it is past midnight UTC.
package cal

import "time"

const (
	dateLayout      = "2006-01-02"
	monthLayout     = "2006-01"
	fallbackZone    = "America/New_York"
	agendaSpanDays  = 13 // today + 13 days = 14 days inclusive
	defaultZoneName = fallbackZone
)

// Window holds inclusive YYYY-MM-DD bounds, matching Episode.airDate's format.
type Window struct {
	Today      string
	AgendaEnd  string
	MonthStart string
	MonthEnd   string
}

// Compute builds the agenda and month windows. tz falls back to
// America/New_York if invalid; monthParam ("YYYY-MM-DD" or "YYYY-MM") falls
// back to the current month if empty or unparseable.
func Compute(now time.Time, tz, monthParam string) Window {
	loc, err := time.LoadLocation(tz)
	if err != nil {
		loc, _ = time.LoadLocation(defaultZoneName)
		if loc == nil {
			loc = time.UTC
		}
	}
	userNow := now.In(loc)

	anchor := firstOfMonth(userNow)
	if monthParam != "" {
		for _, layout := range []string{dateLayout, monthLayout} {
			if t, err := time.ParseInLocation(layout, monthParam, loc); err == nil {
				anchor = firstOfMonth(t)
				break
			}
		}
	}

	return Window{
		Today:      userNow.Format(dateLayout),
		AgendaEnd:  userNow.AddDate(0, 0, agendaSpanDays).Format(dateLayout),
		MonthStart: anchor.Format(dateLayout),
		MonthEnd:   anchor.AddDate(0, 1, -1).Format(dateLayout),
	}
}

func firstOfMonth(t time.Time) time.Time {
	return time.Date(t.Year(), t.Month(), 1, 0, 0, 0, 0, t.Location())
}
