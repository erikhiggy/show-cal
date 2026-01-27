import { prisma } from '$lib/server/db';
import { DateTime } from 'luxon';
import { error } from '@sveltejs/kit';
import type { Episode, Show } from '$lib/generated/prisma/client.js';

interface EpisodeWithShow extends Episode {
  show: Show
}

export async function load({ url }) {
  const monthParam = url.searchParams.get('month');

  const month = monthParam
    ? DateTime.fromISO(monthParam).startOf('month')
    : DateTime.now().startOf('month');

  const monthStart = month.startOf('month').toISODate();
  const monthEnd = month.endOf('month').toISODate();
  if (!monthStart || !monthEnd) throw error(400, 'Invalid month');

  // single test user
  const user = await prisma.user.findFirst({
    include: {
      subscriptions: { include: { show: true } }
    }
  });
  if (!user) throw error(500, 'No user found. Seed a user first.');

  const subscribedShowIds = user.subscriptions.map((s) => s.showId);
  const subscribedShows = user.subscriptions.map((s) => s.show);

  // month episodes (for Month view)
  const monthEpisodes = await prisma.episode.findMany({
    where: {
      showId: { in: subscribedShowIds },
      airDate: { gte: monthStart, lte: monthEnd }
    },
    include: { show: true },
    orderBy: [{ airDate: 'asc' }, { season: 'asc' }, { number: 'asc' }]
  });

  // agenda episodes (Next 14 days)
  const today = DateTime.now().toISODate();
  const agendaEnd = DateTime.now().plus({ days: 13 }).toISODate(); // inclusive 14 days
  if (!today || !agendaEnd) throw error(500, 'Invalid date range');

  const agendaEpisodes = await prisma.episode.findMany({
    where: {
      showId: { in: subscribedShowIds },
      airDate: { gte: today, lte: agendaEnd }
    },
    include: { show: true },
    orderBy: [{ airDate: 'asc' }, { season: 'asc' }, { number: 'asc' }]
  });

  const mapEpisode = (ep: EpisodeWithShow) => ({
    date: ep.airDate!,
    label: ep.title,
    airTime: ep.airTime,
    showId: ep.showId,
    showName: ep.show.name,
    // optional nice-to-have fields
    season: ep.season,
    number: ep.number,
    tvmazeId: ep.tvmazeId
  });

  return {
    month: month.toISODate(),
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

    // Keep existing name if you want, but I’d recommend clarifying:
    monthEvents: monthEpisodes.map(mapEpisode),
    agendaEvents: agendaEpisodes.map(mapEpisode)
  };
}
