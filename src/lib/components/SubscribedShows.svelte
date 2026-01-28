<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import type { SubscribedShow } from '$lib/types';
	import { Button, Listgroup, ListgroupItem, Spinner } from 'flowbite-svelte';
	import { RefreshOutline } from 'flowbite-svelte-icons';

	interface SubscribedShowsProps {
		shows: SubscribedShow[];
	}

	const { shows }: SubscribedShowsProps = $props();

	let busyShowId = $state<string | null>(null);
	let errorMsg = $state<string | null>(null);
	let syncLoading = $state(false);

	async function unsubscribe(showId: string) {
		errorMsg = null;
		busyShowId = showId;

		try {
			const res = await fetch('/api/unsubscribe', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ showId })
			});

			if (!res.ok) throw new Error('Unsubscribe failed');

			await invalidateAll();
		} catch {
			errorMsg = 'Failed to unsubscribe';
		} finally {
			busyShowId = null;
		}
	}

	const syncShows = async (showIds: string[]) => {
		syncLoading = true;
		const promises = showIds.map((showId) => {
			const request = {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ showId })
			};

			return fetch('/api/sync/show', request);
		});

		Promise.all(promises)
			.then(() => {
				console.log(`${showIds.length} Shows synced successfully!`);
				invalidateAll();
			})
			.catch(() => console.log('Failed to sync shows'))
			.finally(() => (syncLoading = false));
	};
</script>

<div>
	<div class="flex gap-2">
		<h1 class="mb-4">Subscribed shows</h1>
		{#if syncLoading}
			<Spinner color="gray" class="mt-0.75" size="4" />
		{:else}
			<RefreshOutline
				class="mt-0.75"
				size="md"
				aria-label="sync shows"
				onclick={() => syncShows(shows.map((show) => show.id))}
			/>
		{/if}
	</div>

	<div class="max-h-100 overflow-y-scroll">
		{#if errorMsg}
			<p class="mb-2 text-sm text-red-600">{errorMsg}</p>
		{/if}

		{#if shows.length === 0}
			<p class="text-sm text-gray-500">No subscriptions yet.</p>
		{:else}
			<Listgroup>
				{#each shows as show (show.id)}
					<ListgroupItem class="flex justify-between">
						<div class="min-w-0">
							<div class="truncate text-sm font-medium">{show.name}</div>
							<div class="text-xs text-gray-500">
								{show.platform ?? show.network ?? 'Unknown'} • {show.status}
							</div>
						</div>

						<Button
							size="xs"
							outline
							disabled={busyShowId === show.id}
							onclick={() => unsubscribe(show.id)}
						>
							{busyShowId === show.id ? '…' : 'Unsubscribe'}
						</Button>
					</ListgroupItem>
				{/each}
			</Listgroup>
		{/if}
	</div>
</div>
