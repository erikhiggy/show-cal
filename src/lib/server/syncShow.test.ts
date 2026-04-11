import { describe, it, expect, vi, beforeEach } from 'vitest';
import { DateTime } from 'luxon';

vi.mock('$lib/server/db', () => ({
	prisma: {
		show: { update: vi.fn() },
		episode: { upsert: vi.fn() }
	}
}));

vi.mock('$lib/server/tvmaze', () => ({
	getShow: vi.fn(),
	getShowEpisodes: vi.fn()
}));

import { syncShowEpisodes } from './syncShow';
import { prisma } from '$lib/server/db';
import { getShow, getShowEpisodes } from '$lib/server/tvmaze';

// Cast to typed mocks for convenience
const mockShow = prisma.show as unknown as { update: ReturnType<typeof vi.fn> };
const mockEpisode = prisma.episode as unknown as { upsert: ReturnType<typeof vi.fn> };
const mockGetShow = getShow as ReturnType<typeof vi.fn>;
const mockGetShowEpisodes = getShowEpisodes as ReturnType<typeof vi.fn>;

// Pin "today" to a known date for all tests
const TODAY = '2026-04-09';

function makeEpisode(airdate: string, overrides: Record<string, unknown> = {}) {
	return {
		id: 1,
		name: 'Test Episode',
		season: 1,
		number: 1,
		airdate,
		airstamp: `${airdate}T21:00:00+00:00`,
		...overrides
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	vi.spyOn(DateTime, 'now').mockReturnValue(DateTime.fromISO(TODAY) as DateTime<true>);
	mockGetShow.mockResolvedValue({ image: null });
	mockGetShowEpisodes.mockResolvedValue([]);
	mockShow.update.mockResolvedValue({});
	mockEpisode.upsert.mockResolvedValue({});
});

describe('syncShowEpisodes', () => {
	it('returns the total episode count returned by TVMaze', async () => {
		mockGetShowEpisodes.mockResolvedValue([makeEpisode('2026-04-10'), makeEpisode('2026-04-11')]);
		const count = await syncShowEpisodes('show-1', 123);
		expect(count).toBe(2);
	});

	it('skips episodes with an airDate strictly before today', async () => {
		mockGetShowEpisodes.mockResolvedValue([
			makeEpisode('2026-04-07'), // 2 days ago — skip
			makeEpisode('2026-04-08'), // yesterday — skip
			makeEpisode('2026-04-09'), // today — include
			makeEpisode('2026-04-10') //  tomorrow — include
		]);
		await syncShowEpisodes('show-1', 123);
		expect(mockEpisode.upsert).toHaveBeenCalledTimes(2);
	});

	it('includes episodes airing exactly today', async () => {
		mockGetShowEpisodes.mockResolvedValue([makeEpisode(TODAY)]);
		await syncShowEpisodes('show-1', 123);
		expect(mockEpisode.upsert).toHaveBeenCalledTimes(1);
	});

	it('excludes episodes from yesterday', async () => {
		mockGetShowEpisodes.mockResolvedValue([makeEpisode('2026-04-08')]);
		await syncShowEpisodes('show-1', 123);
		expect(mockEpisode.upsert).not.toHaveBeenCalled();
	});

	it('updates the show image URL when the TVMaze show has one', async () => {
		mockGetShow.mockResolvedValue({ image: { medium: 'http://example.com/img.jpg' } });
		await syncShowEpisodes('show-1', 123);
		expect(mockShow.update).toHaveBeenCalledWith({
			where: { id: 'show-1' },
			data: { imageUrl: 'http://example.com/img.jpg' }
		});
	});

	it('does not call show.update when the TVMaze show has no image', async () => {
		mockGetShow.mockResolvedValue({ image: null });
		await syncShowEpisodes('show-1', 123);
		expect(mockShow.update).not.toHaveBeenCalled();
	});

	it('marks episodes with number 0 as specials on create', async () => {
		mockGetShowEpisodes.mockResolvedValue([makeEpisode('2026-04-10', { id: 99, number: 0 })]);
		await syncShowEpisodes('show-1', 123);
		expect(mockEpisode.upsert).toHaveBeenCalledWith(
			expect.objectContaining({
				create: expect.objectContaining({ isSpecial: true })
			})
		);
	});

	it('does not mark regular episodes as specials', async () => {
		mockGetShowEpisodes.mockResolvedValue([makeEpisode('2026-04-10', { id: 100, number: 1 })]);
		await syncShowEpisodes('show-1', 123);
		expect(mockEpisode.upsert).toHaveBeenCalledWith(
			expect.objectContaining({
				create: expect.objectContaining({ isSpecial: false })
			})
		);
	});

	it('upserts using the TVMaze episode id as the unique key', async () => {
		mockGetShowEpisodes.mockResolvedValue([makeEpisode('2026-04-10', { id: 42 })]);
		await syncShowEpisodes('show-1', 123);
		expect(mockEpisode.upsert).toHaveBeenCalledWith(
			expect.objectContaining({ where: { tvmazeId: 42 } })
		);
	});

	it('passes the correct showId to episode create', async () => {
		mockGetShowEpisodes.mockResolvedValue([makeEpisode('2026-04-10')]);
		await syncShowEpisodes('show-xyz', 123);
		expect(mockEpisode.upsert).toHaveBeenCalledWith(
			expect.objectContaining({
				create: expect.objectContaining({ showId: 'show-xyz' })
			})
		);
	});
});
