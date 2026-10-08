import { prisma } from '$lib/server/db';
import { getShow, getShowEpisodes } from '$lib/server/tvmaze';
import { DateTime } from 'luxon';

export async function syncShowEpisodes(showId: string, tvmazeId: number) {
	const [showData, episodes] = await Promise.all([getShow(tvmazeId), getShowEpisodes(tvmazeId)]);

	const imageUrl = showData.image?.medium ?? null;
	// Episodes often lack a runtime until close to air; fall back to the show's.
	const showRuntime = showData.runtime ?? showData.averageRuntime ?? null;
	if (imageUrl) {
		await prisma.show.update({ where: { id: showId }, data: { imageUrl } });
	}
	// The server runs in UTC, which can be a day ahead of the user. Keep a one-day
	// buffer so an episode airing tonight (local time) isn't skipped.
	const cutoff = DateTime.now().minus({ days: 1 }).startOf('day');

	for (const ep of episodes) {
		const airDate = DateTime.fromFormat(ep.airdate, 'yyyy-MM-dd');

		if (airDate < cutoff) {
			continue;
		}
		await prisma.episode.upsert({
			where: { tvmazeId: ep.id },
			update: {
				title: ep.name,
				season: ep.season,
				number: ep.number,
				airDate: ep.airdate,
				airTime: ep.airstamp,
				runtime: ep.runtime ?? showRuntime
			},
			create: {
				tvmazeId: ep.id,
				showId,
				title: ep.name,
				season: ep.season,
				number: ep.number,
				airDate: ep.airdate,
				airTime: ep.airstamp,
				runtime: ep.runtime ?? showRuntime,
				isSpecial: ep.number === 0
			}
		});
	}

	return episodes.length;
}
