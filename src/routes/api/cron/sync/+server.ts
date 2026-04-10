import { json } from '@sveltejs/kit';
import { prisma } from '$lib/server/db';
import { syncShowEpisodes } from '$lib/server/syncShow';
import { env } from '$env/dynamic/private';

export async function GET({ request }) {
	const authHeader = request.headers.get('authorization');
	if (authHeader !== `Bearer ${env.CRON_SECRET}`) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const shows = await prisma.show.findMany({
		where: { subscriptions: { some: {} } }
	});

	const results = await Promise.allSettled(
		shows.map((show) => syncShowEpisodes(show.id, show.tvmazeId))
	);

	const succeeded = results.filter((r) => r.status === 'fulfilled').length;
	const failed = results.filter((r) => r.status === 'rejected').length;

	return json({ success: true, synced: succeeded, failed });
}
