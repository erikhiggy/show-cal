<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import { Button, Listgroup, ListgroupItem, Search } from 'flowbite-svelte';

	interface ShowResult {
		tvmazeId: number;
		name: string;
		image: string | null;
		network: string;
		status: string;
		premiered: string | null;
	}

	const { subscribedTvmazeIds = [] } = $props<{
		subscribedTvmazeIds?: number[];
	}>();

	const subscribedSet = $derived.by(() => new Set<number>(subscribedTvmazeIds));

	let query = $state('');
	let timeout: NodeJS.Timeout | undefined = $state();
	let results = $state<ShowResult[]>([]);
	let loading = $state(false);
	let error = $state<string | null>(null);

	async function search(query: string) {
		error = null;

		if (query.trim().length < 2) {
			reset();
			return;
		}

		try {
			const res = await fetch(`/api/search/shows?q=${encodeURIComponent(query)}`);

			if (!res.ok) {
				throw new Error('Search failed');
			}

			results = await res.json();
		} catch {
			error = 'Failed to search shows';
		} finally {
			loading = false;
		}
	}

	async function subscribe(show: {
		tvmazeId: number;
		name: string;
		status: string;
		network: string;
	}) {
		error = null;

		if (subscribedSet.has(show.tvmazeId)) {
			return;
		}

		try {
			const res = await fetch('/api/subscribe', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					tvmazeId: show.tvmazeId,
					name: show.name,
					status: show.status,
					network: show.network
				})
			});

			if (!res.ok) {
				throw new Error('Subscribe failed');
			}

			await invalidateAll();

			query = '';
			reset();
		} catch {
			error = 'Failed to subscribe to show';
		}
	}

	const reset = () => {
		results = [];
		loading = false;
	};

	const handleSearch = () => {
		loading = true;
		if (timeout) clearTimeout(timeout);
		timeout = setTimeout(() => search(query), 500);
	};
</script>

<div class="mb-6">
	<Search
		clearable
		placeholder="Search shows.."
		bind:value={query}
		oninput={handleSearch}
		clearableOnClick={() => reset()}
	/>

	{#if loading}
		<p class="mt-2 text-sm text-gray-500">Searching…</p>
	{/if}

	{#if error}
		<p class="mt-2 text-sm text-red-600">{error}</p>
	{/if}

	{#if results.length > 0}
		<Listgroup active>
			{#each results as show (show.tvmazeId)}
				{@const isSubscribed = subscribedSet.has(show.tvmazeId)}
				<ListgroupItem class="flex items-center justify-between">
					<div class="min-w-0">
						<div>{show.name}</div>
						<div>
							{show.network} • {show.status}
						</div>
					</div>
					<Button disabled={isSubscribed} onclick={() => subscribe(show)}
						>{isSubscribed ? 'Subscribed' : 'Subscribe'}</Button
					>
				</ListgroupItem>
			{/each}
		</Listgroup>
	{/if}
</div>
