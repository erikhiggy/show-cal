import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('$lib/server/tvmaze', () => ({
	searchShows: vi.fn()
}));

import { GET } from '../routes/api/search/shows/+server';
import { searchShows } from '$lib/server/tvmaze';

const mockSearchShows = searchShows as ReturnType<typeof vi.fn>;

function makeEvent(queryString: string) {
	const url = new URL(`http://localhost/api/search/shows${queryString}`);
	return { url, request: new Request(url) } as Parameters<typeof GET>[0];
}

function makeTVMazeShow(overrides: Record<string, unknown> = {}) {
	return {
		show: {
			id: 1,
			name: 'Breaking Bad',
			status: 'Ended',
			premiered: '2008-01-20',
			image: { medium: 'http://img.com/bb.jpg' },
			network: { name: 'AMC' },
			webChannel: null,
			...overrides
		}
	};
}

describe('GET /api/search/shows', () => {
	beforeEach(() => {
		vi.clearAllMocks();
	});

	it('returns an empty array when q is absent', async () => {
		const res = await GET(makeEvent(''));
		expect(await res.json()).toEqual([]);
		expect(mockSearchShows).not.toHaveBeenCalled();
	});

	it('returns an empty array when q is a single character', async () => {
		const res = await GET(makeEvent('?q=b'));
		expect(await res.json()).toEqual([]);
		expect(mockSearchShows).not.toHaveBeenCalled();
	});

	it('calls searchShows and returns mapped results for a valid query', async () => {
		mockSearchShows.mockResolvedValue([makeTVMazeShow()]);

		const res = await GET(makeEvent('?q=breaking'));
		const data = await res.json();

		expect(mockSearchShows).toHaveBeenCalledWith('breaking');
		expect(data).toHaveLength(1);
		expect(data[0]).toMatchObject({
			tvmazeId: 1,
			name: 'Breaking Bad',
			image: 'http://img.com/bb.jpg',
			network: 'AMC',
			status: 'Ended',
			premiered: '2008-01-20'
		});
	});

	it('falls back to webChannel name when network is absent', async () => {
		mockSearchShows.mockResolvedValue([
			makeTVMazeShow({
				id: 2,
				name: 'Stranger Things',
				network: null,
				webChannel: { name: 'Netflix' }
			})
		]);

		const res = await GET(makeEvent('?q=stranger'));
		const data = await res.json();

		expect(data[0].network).toBe('Netflix');
	});

	it('uses "Unknown" when both network and webChannel are absent', async () => {
		mockSearchShows.mockResolvedValue([makeTVMazeShow({ id: 3, network: null, webChannel: null })]);

		const res = await GET(makeEvent('?q=unknown'));
		const data = await res.json();

		expect(data[0].network).toBe('Unknown');
	});

	it('sets image to null when the show has no image', async () => {
		mockSearchShows.mockResolvedValue([makeTVMazeShow({ image: null })]);

		const res = await GET(makeEvent('?q=noimage'));
		const data = await res.json();

		expect(data[0].image).toBeNull();
	});

	it('passes the exact query string to searchShows', async () => {
		mockSearchShows.mockResolvedValue([]);
		await GET(makeEvent('?q=the%20wire'));
		expect(mockSearchShows).toHaveBeenCalledWith('the wire');
	});
});
