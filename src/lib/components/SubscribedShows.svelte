<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { Button, Listgroup, ListgroupItem } from 'flowbite-svelte';

	type SubscribedShow = {
		id: string;
		tvmazeId: number;
		name: string;
		status: string;
		network?: string | null;
		platform?: string | null;
		imageUrl?: string | null;
	};

	const { shows } = $props<{ shows: SubscribedShow[] }>();

	let busyShowId = $state<string | null>(null);
	let errorMsg = $state<string | null>(null);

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
</script>

<div>
	<h1 class="mb-4">Subscribed shows</h1>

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
