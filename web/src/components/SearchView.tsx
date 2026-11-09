import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchShows, useSubscribe } from '../api/hooks';
import type { SearchResult } from '../api/client';
import { useDebouncedValue } from '../lib/useDebouncedValue';
import { ShowThumb } from './ShowThumb';
import { useToast } from './Toast';

const DEBOUNCE_MS = 500;
const MIN_CHARS = 2;

/**
 * `autoFocus`: focus the box on open. Pass false when the tab was reached with the arrow
 * keys, or focus would jump into the input and trap keyboard users off the tab list.
 */
export function SearchView({
	subscribedTvmazeIds,
	autoFocus = true
}: {
	subscribedTvmazeIds: number[];
	autoFocus?: boolean;
}) {
	const toast = useToast();
	const subscribe = useSubscribe();
	const inputRef = useRef<HTMLInputElement>(null);

	const [query, setQuery] = useState('');
	const trimmed = query.trim();
	const debounced = useDebouncedValue(trimmed, DEBOUNCE_MS);
	const search = useSearchShows(debounced);

	const subscribed = useMemo(() => new Set(subscribedTvmazeIds), [subscribedTvmazeIds]);
	const adding = subscribe.isPending ? subscribe.variables.tvmazeId : null;

	useEffect(() => {
		if (autoFocus) inputRef.current?.focus();
		// Only on open: later prop changes must not steal focus.
	}, []);

	const tooShort = trimmed.length < MIN_CHARS;
	// Results belong to `debounced`; while the user is still typing past it they're stale.
	const results = tooShort ? [] : (search.data ?? []);
	const settled = !tooShort && debounced === trimmed && !search.isFetching;

	const onSubscribe = (show: SearchResult) =>
		subscribe.mutate(show, {
			onSuccess: () => {
				toast(`${show.name} added`);
				setQuery('');
				// The clicked button unmounts with the results; keep keyboard focus in the box.
				inputRef.current?.focus();
			},
			// A 502 here means "subscribed, but episode sync failed": the show was still
			// added (the list refreshes either way), so say what the server said.
			onError: (e) => toast(e.message || 'Failed to subscribe', 'error')
		});

	return (
		<section aria-label="Search shows" className="flex h-full flex-col">
			<div className="border-b border-gray-200 px-4 py-3">
				<input
					ref={inputRef}
					value={query}
					onChange={(e) => setQuery(e.target.value)}
					type="search"
					placeholder="Search shows…"
					aria-label="Search for TV shows"
					className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-base text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-200 md:text-sm"
				/>
				{!tooShort && !settled && !search.isError && <p className="mt-2 text-xs text-gray-400">Searching…</p>}
			</div>

			<div className="flex-1 overflow-y-auto">
				{tooShort ? (
					<div className="flex flex-col items-center justify-center px-6 py-16 text-center">
						<p className="text-sm text-gray-400">Type at least {MIN_CHARS} characters to search</p>
					</div>
				) : search.isError && settled ? (
					<div className="px-4 py-12 text-center">
						<p className="text-sm text-gray-500">Search failed.</p>
						<button
							type="button"
							className="mt-2 text-sm font-medium text-primary-600 hover:underline"
							onClick={() => search.refetch()}
						>
							Try again
						</button>
					</div>
				) : settled && results.length === 0 ? (
					<div className="px-4 py-12 text-center">
						<p className="text-sm text-gray-500">No shows found for "{trimmed}"</p>
					</div>
				) : (
					<ul>
						{results.map((show) => {
							const isSubscribed = subscribed.has(show.tvmazeId);
							return (
								<li
									key={show.tvmazeId}
									className="flex items-center gap-3 border-b border-gray-100 px-4 py-3 last:border-0"
								>
									<ShowThumb name={show.name} imageUrl={show.image} className="h-12 w-12" />
									<div className="min-w-0 flex-1">
										<p className="truncate text-sm font-semibold text-gray-900">{show.name}</p>
										<p className="truncate text-xs text-gray-400">
											{show.network} · {show.status}
											{show.premiered && ` · ${show.premiered.slice(0, 4)}`}
										</p>
									</div>
									<button
										type="button"
										aria-label={isSubscribed ? `Subscribed to ${show.name}` : `Subscribe to ${show.name}`}
										className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 ${
											isSubscribed
												? 'bg-gray-100 text-gray-500 ring-1 ring-gray-200'
												: 'bg-primary-500 text-white hover:bg-primary-600'
										}`}
										disabled={isSubscribed || adding === show.tvmazeId}
										onClick={() => onSubscribe(show)}
									>
										{isSubscribed ? '✓ Subscribed' : adding === show.tvmazeId ? 'Adding…' : 'Subscribe'}
									</button>
								</li>
							);
						})}
					</ul>
				)}
			</div>
		</section>
	);
}
