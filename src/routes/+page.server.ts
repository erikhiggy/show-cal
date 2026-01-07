import { prisma } from '$lib/server/db';
import { DateTime } from 'luxon';

export async function load({ url }) {
  const monthParam = url.searchParams.get('month');

  // Default to current month if none provided
  const month = monthParam
    ? DateTime.fromISO(monthParam)
    : DateTime.now().startOf('month');

  const start = month.startOf('month').toISODate() ?? '2026-01-01';
  const end = month.endOf('month').toISODate() ?? '2026-01-01';

  const episodes = await prisma.episode.findMany({
    where: {
      airDate: {
        gte: start,
        lte: end
      }
    },
    include: { show: true }
  });

  return {
    month: month.toISODate(), // keep page + calendar in sync
    events: episodes.map((ep) => ({
      date: ep.airDate!, // safe due to filter
      label: ep.title,
      showId: ep.showId,
      showName: ep.show.name
    }))
  };
}
