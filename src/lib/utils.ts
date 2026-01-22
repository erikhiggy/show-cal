import type { CalendarEvent } from '$lib/types';
import type { Episode } from '$lib/generated/prisma/client';

/**
 * Convert a list of episodes into a map of date → CalendarEvent[]
 */
export function episodesToCalendarEvents(
	showName: string,
	episodes: Episode[]
): Record<string, CalendarEvent[]> {
	const events: Record<string, CalendarEvent[]> = {};

	episodes.forEach((ep) => {
		// Skip episodes with no air date
		if (!ep.airDate) return;

		const date = ep.airDate; // assuming YYYY-MM-DD
		const label = `S${ep.season}E${ep.number}`;

		if (!events[date]) {
			events[date] = [];
		}

		events[date].push({
			date,
			showId: ep.showId,
			showName,
			platform: undefined, // optional
			label
		});
	});

	return events;
}

export function lockBodyScroll(enabled: boolean) {
	if (!enabled) return;

	const scrollY = window.scrollY;
	document.body.style.position = 'fixed';
	document.body.style.top = `-${scrollY}px`;
	document.body.style.width = '100%';

	return () => {
		document.body.style.position = '';
		document.body.style.top = '';
		document.body.style.width = '';
		window.scrollTo(0, scrollY);
	};
}
