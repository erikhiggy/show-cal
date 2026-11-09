import { useSyncAll, useUnsubscribe } from '../api/hooks';
import type { Show } from '../api/client';
import { ShowThumb } from './ShowThumb';
import { useToast } from './Toast';

/** `shows` is undefined until the calendar loads; `failed` means it never will without a retry. */
export function ShowsView({ shows, failed = false }: { shows: Show[] | undefined; failed?: boolean }) {
	const toast = useToast();
	const unsubscribe = useUnsubscribe();
	const syncAll = useSyncAll();

	const list = shows ?? [];
	const removing = unsubscribe.isPending ? unsubscribe.variables : null;

	const onRemove = (show: Show) =>
		unsubscribe.mutate(show.id, {
			onSuccess: () => toast(`Removed ${show.name}`),
			onError: () => toast('Failed to unsubscribe', 'error')
		});

	const onSyncAll = () =>
		syncAll.mutate(list, {
			onSuccess: ({ ok, total }) =>
				ok === total
					? toast('Shows synced')
					: toast(ok === 0 ? 'Sync failed' : `Synced ${ok} of ${total} shows`, 'error'),
			onError: () => toast('Sync failed', 'error')
		});

	return (
		<section aria-label="Subscribed shows" className="flex h-full flex-col">
			<div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
				<h2 className="text-sm font-semibold text-gray-900">My Shows</h2>
				<button
					type="button"
					aria-label="Sync all shows"
					className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
					disabled={syncAll.isPending || list.length === 0}
					onClick={onSyncAll}
				>
					{syncAll.isPending ? 'Syncing…' : 'Sync'}
				</button>
			</div>

			<div className="flex-1 overflow-y-auto">
				{shows === undefined ? (
					<p className="px-4 py-6 text-sm text-gray-400">{failed ? "Couldn't load shows." : 'Loading…'}</p>
				) : list.length === 0 ? (
					<div className="flex flex-col items-center justify-center px-6 py-16 text-center">
						<p className="text-sm font-medium text-gray-500">No shows yet</p>
						<p className="mt-1 text-xs text-gray-400">Search for shows to subscribe.</p>
					</div>
				) : (
					<ul>
						{list.map((show) => (
							<li
								key={show.id}
								className="flex items-center gap-3 border-b border-gray-100 px-4 py-3 last:border-0"
							>
								<ShowThumb name={show.name} imageUrl={show.imageUrl} className="h-10 w-10" />
								<div className="min-w-0 flex-1">
									<p className="truncate text-sm font-medium text-gray-900">{show.name}</p>
									<p className="truncate text-xs text-gray-400">
										{show.platform ?? show.network ?? 'Unknown'} · {show.status}
									</p>
								</div>
								<button
									type="button"
									aria-label={`Remove ${show.name}`}
									className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium text-gray-500 ring-1 ring-gray-200 hover:bg-red-50 hover:text-red-600 hover:ring-red-200 disabled:opacity-50"
									disabled={removing === show.id}
									onClick={() => onRemove(show)}
								>
									{removing === show.id ? '…' : 'Remove'}
								</button>
							</li>
						))}
					</ul>
				)}
			</div>
		</section>
	);
}
