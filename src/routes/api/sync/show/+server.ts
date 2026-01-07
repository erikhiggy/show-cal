import { json } from '@sveltejs/kit';
import { prisma } from '$lib/server/db';
import { syncShowEpisodes } from '$lib/server/syncShow';

export async function POST({ request }) {
  const { showId } = await request.json();

  const show = await prisma.show.findUnique({
    where: { id: showId },
  });

  if (!show) {
    return json({ error: 'Show not found' }, { status: 404 });
  }

  const count = await syncShowEpisodes(show.id, show.tvmazeId);

  return json({
    success: true,
    episodesSynced: count,
  });
}
