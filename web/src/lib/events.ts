import type { Event } from '../api/client';

/** Episodes without an air time sort last. */
export function byAirTime(a: Event, b: Event): number {
	if (!a.airTime) return 1;
	if (!b.airTime) return -1;
	return a.airTime.localeCompare(b.airTime);
}

export function groupByDate(events: Event[]): Map<string, Event[]> {
	const map = new Map<string, Event[]>();
	for (const e of events) {
		const list = map.get(e.date);
		if (list) list.push(e);
		else map.set(e.date, [e]);
	}
	return map;
}
