import { json } from '@sveltejs/kit';
import { searchShows } from '$lib/server/tvmaze';

export async function GET({ url }) {
	const q = url.searchParams.get('q');

	if (!q || q.length < 2) {
		return json([]);
	}

	const results = await searchShows(q);

	interface TVMazeResult {
		show: {
			id: number;
			name: string;
			status: string;
			premiered: string | null;
			image?: { medium?: string };
			network?: { name?: string };
			webChannel?: { name?: string };
		};
	}

	return json(
		results.map((r: TVMazeResult) => ({
			tvmazeId: r.show.id,
			name: r.show.name,
			image: r.show.image?.medium ?? null,
			network: r.show.network?.name ?? r.show.webChannel?.name ?? 'Unknown',
			status: r.show.status,
			premiered: r.show.premiered
		}))
	);
}
