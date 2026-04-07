import { json } from '@sveltejs/kit';
import { prisma } from '$lib/server/db';
import { syncShowEpisodes } from '$lib/server/syncShow';

export async function POST({ request }) {
	const { tvmazeId, name, status, network, imageUrl } = await request.json();

	// For MVP: assume a single user
	const user = await prisma.user.findFirst();
	if (!user) {
		return json({ error: 'No user found' }, { status: 400 });
	}

	const show = await prisma.show.upsert({
		where: { tvmazeId },
		update: { imageUrl: imageUrl ?? undefined },
		create: {
			tvmazeId,
			name,
			status,
			network,
			imageUrl: imageUrl ?? null
		}
	});

	await prisma.subscription.upsert({
		where: {
			userId_showId: {
				userId: user.id,
				showId: show.id
			}
		},
		update: {},
		create: {
			userId: user.id,
			showId: show.id
		}
	});

	await syncShowEpisodes(show.id, tvmazeId);

	return json({ success: true });
}
