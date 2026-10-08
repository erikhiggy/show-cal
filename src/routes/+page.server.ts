import { prisma } from '$lib/server/db';
import { DateTime } from 'luxon';
import { error } from '@sveltejs/kit';
import type { Episode, Show } from '$lib/generated/prisma/client.js';

interface EpisodeWithShow extends Episode {
	show: Show;
}

export async function load({ url }) {
	const user = await prisma.user.findFirst({
		include: {
			subscriptions: { include: { show: true } }
		}
	});
	if (!user) throw error(500, 'No user found. Seed a user first.');

	const subscribedShowIds = user.subscriptions.map((s) => s.showId);
	const subscribedShows = user.subscriptions.map((s) => s.show);

	// The server runs in UTC, so "today" must be computed in the user's timezone;
	// otherwise tonight's episodes vanish once it's past midnight UTC.
	let userNow = DateTime.now().setZone(user.timezone);
	if (!userNow.isValid) userNow = DateTime.now().setZone('America/New_York');
	const zone = userNow.zone;

	const today = userNow.toISODate();
	const agendaEnd = userNow.plus({ days: 13 }).toISODate();
	if (!today || !agendaEnd) throw error(500, 'Invalid date range');

	const monthParam = url.searchParams.get('month');
	const parsedMonth = monthParam ? DateTime.fromISO(monthParam, { zone }) : null;
	const monthAnchor =
		parsedMonth && parsedMonth.isValid ? parsedMonth.startOf('month') : userNow.startOf('month');

	const monthStart = monthAnchor.toISODate();
	const monthEnd = monthAnchor.endOf('month').toISODate();
	if (!monthStart || !monthEnd) throw error(500, 'Invalid month range');

	const [agendaEpisodes, monthEpisodes] = await Promise.all([
		prisma.episode.findMany({
			where: {
				showId: { in: subscribedShowIds },
				airDate: { gte: today, lte: agendaEnd }
			},
			include: { show: true },
			orderBy: [{ airDate: 'asc' }, { season: 'asc' }, { number: 'asc' }]
		}),
		prisma.episode.findMany({
			where: {
				showId: { in: subscribedShowIds },
				airDate: { gte: monthStart, lte: monthEnd }
			},
			include: { show: true },
			orderBy: [{ airDate: 'asc' }, { season: 'asc' }, { number: 'asc' }]
		})
	]);

	const mapEpisode = (ep: EpisodeWithShow) => ({
		date: ep.airDate!,
		label: ep.title,
		airTime: ep.airTime,
		runtime: ep.runtime,
		showId: ep.showId,
		showName: ep.show.name,
		imageUrl: ep.show.imageUrl,
		season: ep.season,
		number: ep.number,
		tvmazeId: ep.tvmazeId
	});

	return {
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
		agendaEvents: agendaEpisodes.map(mapEpisode),
		monthEvents: monthEpisodes.map(mapEpisode),
		month: monthStart,
		today
	};
}
