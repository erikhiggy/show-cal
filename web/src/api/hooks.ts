import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { mapWithConcurrency } from '../lib/concurrency';
import { api, type SearchResult, type Show } from './client';
import { unwrap } from './unwrap';

/** Calendar data. `month` is any date in the wanted month; omit for the current one. */
export function useCalendar(month?: string) {
	return useQuery({
		queryKey: ['calendar', month ?? 'current'],
		queryFn: async ({ signal }) => {
			return unwrap(await api.GET('/api/calendar', { params: { query: { month } }, signal }));
		},
		// Keep showing the old month while the next one loads.
		placeholderData: keepPreviousData
	});
}

// ---- search ---------------------------------------------------------------

/** TVMaze search. Disabled until the query has at least 2 characters. */
export function useSearchShows(q: string) {
	return useQuery({
		queryKey: ['search', q],
		enabled: q.length >= 2,
		queryFn: async ({ signal }) => {
			return unwrap(await api.GET('/api/search/shows', { params: { query: { q } }, signal }));
		}
	});
}

// ---- mutations ------------------------------------------------------------
// Every mutation refreshes all cached calendars (any month), since the
// subscribed-show list and the episodes both change.

function useRefreshCalendar() {
	const qc = useQueryClient();
	return () => qc.invalidateQueries({ queryKey: ['calendar'] });
}

export function useSubscribe() {
	const refresh = useRefreshCalendar();
	return useMutation({
		mutationFn: async (show: SearchResult) => {
			unwrap(
				await api.POST('/api/subscriptions', {
					body: {
						tvmazeId: show.tvmazeId,
						name: show.name,
						status: show.status,
						network: show.network,
						imageUrl: show.image
					}
				})
			);
		},
		// Refresh on failure too: a 502 ("subscribed, but episode sync failed")
		// keeps the subscription, so the show list has changed regardless.
		onSettled: refresh
	});
}

export function useUnsubscribe() {
	const refresh = useRefreshCalendar();
	return useMutation({
		mutationFn: async (showId: string) => {
			unwrap(await api.DELETE('/api/subscriptions/{showId}', { params: { path: { showId } } }));
		},
		onSuccess: refresh
	});
}

/** Max simultaneous syncs; each costs the server 2 TVMaze requests (rate-limited). */
const SYNC_CONCURRENCY = 3;

export type SyncAllResult = { ok: number; total: number };

export function useSyncAll() {
	const refresh = useRefreshCalendar();
	return useMutation({
		mutationFn: async (shows: Show[]): Promise<SyncAllResult> => {
			const results = await mapWithConcurrency(shows, SYNC_CONCURRENCY, async (show) => {
				unwrap(await api.POST('/api/shows/{showId}/sync', { params: { path: { showId: show.id } } }));
			});
			return { ok: results.filter((r) => r.ok).length, total: shows.length };
		},
		onSettled: refresh
	});
}
