import { describe, it, expect } from 'vitest';
import { episodesToCalendarEvents } from './utils';
import type { Episode } from './generated/prisma/client';

function makeEpisode(overrides: Partial<Episode> = {}): Episode {
	return {
		id: 'ep-1',
		tvmazeId: 1,
		showId: 'show-1',
		season: 1,
		number: 1,
		title: 'Pilot',
		airDate: '2026-04-09',
		airTime: null,
		isSpecial: false,
		...overrides
	};
}

describe('episodesToCalendarEvents', () => {
	it('returns an empty object for an empty episode list', () => {
		expect(episodesToCalendarEvents('Show', [])).toEqual({});
	});

	it('groups an episode under its airDate key', () => {
		const ep = makeEpisode({ airDate: '2026-04-09', season: 1, number: 1 });
		const result = episodesToCalendarEvents('Breaking Bad', [ep]);

		expect(result['2026-04-09']).toHaveLength(1);
		expect(result['2026-04-09'][0]).toMatchObject({
			date: '2026-04-09',
			showId: 'show-1',
			showName: 'Breaking Bad',
			label: 'S1E1'
		});
	});

	it('formats the label as S{season}E{number}', () => {
		const ep = makeEpisode({ season: 3, number: 12 });
		const result = episodesToCalendarEvents('Show', [ep]);
		expect(result['2026-04-09'][0].label).toBe('S3E12');
	});

	it('skips episodes with a falsy airDate', () => {
		const ep = makeEpisode({ airDate: null as unknown as string });
		expect(episodesToCalendarEvents('Show', [ep])).toEqual({});
	});

	it('groups multiple episodes on the same date under one key', () => {
		const ep1 = makeEpisode({ id: 'ep-1', tvmazeId: 1, airDate: '2026-04-09', number: 1 });
		const ep2 = makeEpisode({ id: 'ep-2', tvmazeId: 2, airDate: '2026-04-09', number: 2 });
		const result = episodesToCalendarEvents('Show', [ep1, ep2]);

		expect(result['2026-04-09']).toHaveLength(2);
	});

	it('creates separate keys for episodes on different dates', () => {
		const ep1 = makeEpisode({ id: 'ep-1', tvmazeId: 1, airDate: '2026-04-09', number: 1 });
		const ep2 = makeEpisode({ id: 'ep-2', tvmazeId: 2, airDate: '2026-04-10', number: 2 });
		const result = episodesToCalendarEvents('Show', [ep1, ep2]);

		expect(Object.keys(result)).toHaveLength(2);
		expect(result['2026-04-09']).toHaveLength(1);
		expect(result['2026-04-10']).toHaveLength(1);
	});

	it('uses the provided showName on every event', () => {
		const ep = makeEpisode();
		const result = episodesToCalendarEvents('My Show', [ep]);
		expect(result['2026-04-09'][0].showName).toBe('My Show');
	});

	it('sets platform to undefined on every event', () => {
		const ep = makeEpisode();
		const result = episodesToCalendarEvents('Show', [ep]);
		expect(result['2026-04-09'][0].platform).toBeUndefined();
	});
});
