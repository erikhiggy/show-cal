import { prisma } from '$lib/server/db';
import { DateTime } from 'luxon';
import { error } from '@sveltejs/kit';

export async function load({ url }) {
  const monthParam = url.searchParams.get('month');

  const month = monthParam
    ? DateTime.fromISO(monthParam).startOf('month')
    : DateTime.now().startOf('month');

  const start = month.startOf('month').toISODate();
  const end = month.endOf('month').toISODate();

  if (!start || !end) {
    throw error(400, 'Invalid month');
  }

  const user = await prisma.user.findFirst({
    include: {
      subscriptions: {
        include: {
          show: true
        }
      }
    }
  });

  if (!user) {
    throw error(500, 'No user found. Seed a user first.');
  }

  const episodes = await prisma.episode.findMany({
    where: {
      airDate: {
        gte: start,
        lte: end
      },
      showId: { in: user.subscriptions.map((s) => s.showId) }
    },
    include: { show: true }
  });

  const subscribedShows = user.subscriptions.map((s) => s.show);

  return {
    month: month.toISODate(), // e.g. "2026-01-01"
    subscribedShows: subscribedShows.map((show) => ({
      id: show.id,
      tvmazeId: show.tvmazeId,
      name: show.name,
      status: show.status,
      network: show.network,
      platform: show.platform,
      imageUrl: show.imageUrl
    })),
    subscribedTvmazeIds: subscribedShows.map((s) => s.tvmazeId),
    events: episodes.map((ep) => ({
      date: ep.airDate!, // safe because gte/lte filter
      label: ep.title,
      showId: ep.showId,
      showName: ep.show.name
    }))
  };
}
