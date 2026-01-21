import { prisma } from '$lib/server/db';
import { getShowEpisodes } from '$lib/server/tvmaze';
import { DateTime } from 'luxon';

export async function syncShowEpisodes(showId: string, tvmazeId: number) {
	const episodes = await getShowEpisodes(tvmazeId);
	const today = DateTime.now().setZone('America/New_York');

	for (const ep of episodes) {
		const airDateFormatted = DateTime.fromFormat(ep.airdate, 'yyyy-MM-dd').setZone(
			'America/New_York'
		);
		const airDateStartOfDay = airDateFormatted.startOf('day');
		const todayStartOfDay = today.startOf('day');
		console.log({
			Season: ep.season,
			Episode: ep.number,
			'Airdate day': airDateStartOfDay,
			Today: todayStartOfDay
		});

		if (airDateStartOfDay < todayStartOfDay) {
			continue;
		}
		await prisma.episode.upsert({
			where: { tvmazeId: ep.id },
			update: {
				title: ep.name,
				season: ep.season,
				number: ep.number,
				airDate: ep.airdate
			},
			create: {
				tvmazeId: ep.id,
				showId,
				title: ep.name,
				season: ep.season,
				number: ep.number,
				airDate: ep.airdate,
				isSpecial: ep.number === 0
			}
		});
	}

	return episodes.length;
}
