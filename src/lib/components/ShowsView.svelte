<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import type { SubscribedShow } from '$lib/types';
	import { toastStore } from '$lib/stores/toast.svelte';

	interface ShowsViewProps {
		shows: SubscribedShow[];
	}

	const { shows }: ShowsViewProps = $props();

	let busyShowId = $state<string | null>(null);
	let syncLoading = $state(false);

	function showInitials(name: string) {
		return name
			.split(' ')
			.slice(0, 2)
			.map((w) => w[0])
			.join('')
			.toUpperCase();
	}

	async function unsubscribe(showId: string) {
		busyShowId = showId;
		try {
			const res = await fetch('/api/unsubscribe', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ showId })
			});
			if (!res.ok) throw new Error();
			await invalidateAll();
			toastStore.add('Unsubscribed');
		} catch {
			toastStore.add('Failed to unsubscribe', 'error');
		} finally {
			busyShowId = null;
		}
	}

	async function syncAll() {
		if (shows.length === 0) return;
		syncLoading = true;
		try {
			await Promise.all(
				shows.map((show) =>
					fetch('/api/sync/show', {
						method: 'POST',
						headers: { 'Content-Type': 'application/json' },
						body: JSON.stringify({ showId: show.id })
					})
				)
			);
			await invalidateAll();
			toastStore.add('Shows synced');
		} catch {
			toastStore.add('Sync failed', 'error');
		} finally {
			syncLoading = false;
		}
	}
</script>

<section aria-label="Subscribed shows" class="flex h-full flex-col">
	<!-- Header -->
	<div class="flex items-center justify-between border-b border-gray-200 px-4 py-3">
		<h2 class="text-sm font-semibold text-gray-900">My Shows</h2>
		<button
			type="button"
			class="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-100 disabled:opacity-50"
			disabled={syncLoading || shows.length === 0}
			onclick={syncAll}
			aria-label="Sync all shows"
		>
			{#if syncLoading}
				<svg
					class="h-3.5 w-3.5 animate-spin text-gray-500"
					viewBox="0 0 24 24"
					fill="none"
					aria-hidden="true"
				>
					<circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"
					></circle>
					<path
						class="opacity-75"
						fill="currentColor"
						d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
					></path>
				</svg>
				Syncing…
			{:else}
				<svg class="h-3.5 w-3.5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
					<path
						fill-rule="evenodd"
						d="M15.312 11.424a5.5 5.5 0 0 1-9.201 2.466l-.312-.311h2.433a.75.75 0 0 0 0-1.5H3.989a.75.75 0 0 0-.75.75v4.242a.75.75 0 0 0 1.5 0v-2.43l.31.31a7 7 0 0 0 11.712-3.138.75.75 0 0 0-1.449-.39Zm1.23-3.723a.75.75 0 0 0 .219-.53V2.929a.75.75 0 0 0-1.5 0V5.36l-.31-.31A7 7 0 0 0 3.239 8.188a.75.75 0 1 0 1.448.389A5.5 5.5 0 0 1 13.89 6.11l.311.31h-2.432a.75.75 0 0 0 0 1.5h4.243a.75.75 0 0 0 .53-.219Z"
						clip-rule="evenodd"
					/>
				</svg>
				Sync
			{/if}
		</button>
	</div>

	<!-- List -->
	<div class="flex-1 overflow-y-auto">
		{#if shows.length === 0}
			<div class="flex flex-col items-center justify-center px-6 py-16 text-center">
				<p class="text-sm font-medium text-gray-500">No shows yet</p>
				<p class="mt-1 text-xs text-gray-400">Search for shows to subscribe.</p>
			</div>
		{:else}
			<ul>
				{#each shows as show (show.id)}
					<li class="flex items-center gap-3 border-b border-gray-100 px-4 py-3 last:border-0">
						<!-- Thumbnail -->
						<div class="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-gray-100">
							{#if show.imageUrl}
								<img src={show.imageUrl} alt={show.name} class="h-full w-full object-cover" />
							{:else}
								<div
									class="flex h-full w-full items-center justify-center bg-primary-100 text-xs font-bold text-primary-700"
								>
									{showInitials(show.name)}
								</div>
							{/if}
						</div>

						<!-- Info -->
						<div class="min-w-0 flex-1">
							<p class="truncate text-sm font-medium text-gray-900">{show.name}</p>
							<p class="truncate text-xs text-gray-400">
								{show.platform ?? show.network ?? 'Unknown'} · {show.status}
							</p>
						</div>

						<!-- Unsubscribe -->
						<button
							type="button"
							class="shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium text-gray-500 ring-1 ring-gray-200 hover:bg-red-50 hover:text-red-600 hover:ring-red-200 disabled:opacity-50"
							disabled={busyShowId === show.id}
							onclick={() => unsubscribe(show.id)}
						>
							{busyShowId === show.id ? '…' : 'Remove'}
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>
