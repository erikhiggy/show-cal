import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('$lib/server/db', () => ({
	prisma: {
		user: { findFirst: vi.fn() },
		show: { upsert: vi.fn() },
		subscription: { upsert: vi.fn() }
	}
}));

vi.mock('$lib/server/syncShow', () => ({
	syncShowEpisodes: vi.fn()
}));

import { POST } from '../routes/api/subscribe/+server';
import { prisma } from '$lib/server/db';
import { syncShowEpisodes } from '$lib/server/syncShow';

const mockUser = prisma.user as unknown as { findFirst: ReturnType<typeof vi.fn> };
const mockShow = prisma.show as unknown as { upsert: ReturnType<typeof vi.fn> };
const mockSubscription = prisma.subscription as unknown as { upsert: ReturnType<typeof vi.fn> };
const mockSync = syncShowEpisodes as ReturnType<typeof vi.fn>;

function makeEvent(body: Record<string, unknown>) {
	return { request: { json: async () => body } } as Parameters<typeof POST>[0];
}

const defaultBody = {
	tvmazeId: 1,
	name: 'Breaking Bad',
	status: 'Ended',
	network: 'AMC',
	imageUrl: 'http://img.com/bb.jpg'
};

describe('POST /api/subscribe', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		mockSync.mockResolvedValue(5);
		mockShow.upsert.mockResolvedValue({ id: 'show-1', tvmazeId: 1 });
		mockSubscription.upsert.mockResolvedValue({});
	});

	it('returns 400 with an error message when no user exists', async () => {
		mockUser.findFirst.mockResolvedValue(null);

		const res = await POST(makeEvent(defaultBody));

		expect(res.status).toBe(400);
		expect(await res.json()).toMatchObject({ error: 'No user found' });
		expect(mockShow.upsert).not.toHaveBeenCalled();
	});

	it('returns success and syncs episodes when everything succeeds', async () => {
		mockUser.findFirst.mockResolvedValue({ id: 'linds' });

		const res = await POST(makeEvent(defaultBody));

		expect(res.status).toBe(200);
		expect(await res.json()).toMatchObject({ success: true });
		expect(mockSync).toHaveBeenCalledOnce();
	});

	it('calls syncShowEpisodes with the upserted show id and the tvmazeId from the request', async () => {
		mockUser.findFirst.mockResolvedValue({ id: 'linds' });
		mockShow.upsert.mockResolvedValue({ id: 'show-abc', tvmazeId: 99 });

		await POST(makeEvent({ ...defaultBody, tvmazeId: 99 }));

		expect(mockSync).toHaveBeenCalledWith('show-abc', 99);
	});

	it('creates the subscription linking the found user to the upserted show', async () => {
		mockUser.findFirst.mockResolvedValue({ id: 'linds' });
		mockShow.upsert.mockResolvedValue({ id: 'show-1', tvmazeId: 1 });

		await POST(makeEvent(defaultBody));

		expect(mockSubscription.upsert).toHaveBeenCalledWith(
			expect.objectContaining({
				create: { userId: 'linds', showId: 'show-1' }
			})
		);
	});

	it('upserts the show with the tvmazeId as the unique key', async () => {
		mockUser.findFirst.mockResolvedValue({ id: 'linds' });

		await POST(makeEvent(defaultBody));

		expect(mockShow.upsert).toHaveBeenCalledWith(
			expect.objectContaining({ where: { tvmazeId: 1 } })
		);
	});

	it('passes imageUrl as null to the show upsert when not provided', async () => {
		mockUser.findFirst.mockResolvedValue({ id: 'linds' });

		await POST(makeEvent({ ...defaultBody, imageUrl: null }));

		expect(mockShow.upsert).toHaveBeenCalledWith(
			expect.objectContaining({
				create: expect.objectContaining({ imageUrl: null })
			})
		);
	});
});
