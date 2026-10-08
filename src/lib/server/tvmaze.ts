const BASE_URL = 'https://api.tvmaze.com';

export async function searchShows(query: string) {
	const res = await fetch(`${BASE_URL}/search/shows?q=${encodeURIComponent(query)}`);
	if (!res.ok) throw new Error('TVMaze search failed');
	return res.json();
}

export async function getShow(tvmazeId: number) {
	const res = await fetch(`${BASE_URL}/shows/${tvmazeId}`);
	if (!res.ok) throw new Error('TVMaze show fetch failed');
	return res.json() as Promise<{
		image?: { medium?: string };
		runtime?: number | null;
		averageRuntime?: number | null;
	}>;
}

export async function getShowEpisodes(tvmazeId: number) {
	const res = await fetch(`${BASE_URL}/shows/${tvmazeId}/episodes`);
	if (!res.ok) throw new Error('TVMaze episodes fetch failed');
	return res.json();
}
