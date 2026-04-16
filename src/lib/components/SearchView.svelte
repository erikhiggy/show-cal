<script lang="ts">
	import { invalidateAll } from '$app/navigation';
	import type { SearchResult } from '$lib/types';
	import { toastStore } from '$lib/stores/toast.svelte';

	interface SearchViewProps {
		subscribedTvmazeIds: number[];
	}

	const { subscribedTvmazeIds }: SearchViewProps = $props();

	const subscribedSet = $derived(new Set<number>(subscribedTvmazeIds));

	let query = $state('');
	let results = $state<SearchResult[]>([]);
	let loading = $state(false);
	let debounceTimer: ReturnType<typeof setTimeout> | undefined;
	let inputEl = $state<HTMLInputElement | null>(null);
	let busyId = $state<number | null>(null);

	$effect(() => {
		inputEl?.focus();
	});

	function handleInput() {
		if (debounceTimer) clearTimeout(debounceTimer);
		if (query.trim().length < 2) {
			results = [];
			loading = false;
			return;
		}
		debounceTimer = setTimeout(() => doSearch(query), 500);
	}

	async function doSearch(q: string) {
		loading = true;
		try {
			const res = await fetch(`/api/search/shows?q=${encodeURIComponent(q)}`);
			if (!res.ok) throw new Error();
			results = await res.json();
		} catch {
			toastStore.add('Search failed', 'error');
			results = [];
		} finally {
			loading = false;
		}
	}

	async function subscribe(show: SearchResult) {
		if (subscribedSet.has(show.tvmazeId)) return;
		busyId = show.tvmazeId;
		try {
			const res = await fetch('/api/subscribe', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					tvmazeId: show.tvmazeId,
					name: show.name,
					status: show.status,
					network: show.network,
					imageUrl: show.image
				})
			});
			if (!res.ok) throw new Error();
			await invalidateAll();
			toastStore.add(`${show.name} added`);
			query = '';
			results = [];
		} catch {
			toastStore.add('Failed to subscribe', 'error');
		} finally {
			busyId = null;
		}
	}

	function showInitials(name: string) {
		return name
			.split(' ')
			.slice(0, 2)
			.map((w) => w[0])
			.join('')
			.toUpperCase();
	}
</script>

<section aria-label="Search shows" class="flex h-full flex-col">
	<!-- Search input -->
	<div class="border-b border-gray-200 px-4 py-3">
		<div class="relative">
			<svg
				class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
				viewBox="0 0 20 20"
				fill="currentColor"
				aria-hidden="true"
			>
				<path
					fill-rule="evenodd"
					d="M9 3.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM2 9a7 7 0 1 1 12.452 4.391l3.328 3.329a.75.75 0 1 1-1.06 1.06l-3.329-3.328A7 7 0 0 1 2 9Z"
					clip-rule="evenodd"
				/>
			</svg>
			<input
				bind:this={inputEl}
				bind:value={query}
				oninput={handleInput}
				type="search"
				placeholder="Search shows…"
				aria-label="Search for TV shows"
				class="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-4 text-base md:text-sm text-gray-900 placeholder-gray-400 focus:border-primary-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary-200"
			/>
		</div>
		{#if loading}
			<p class="mt-2 text-xs text-gray-400">Searching…</p>
		{/if}
	</div>

	<!-- Results -->
	<div class="flex-1 overflow-y-auto">
		{#if results.length === 0 && !loading && query.trim().length >= 2}
			<div class="px-4 py-12 text-center">
				<p class="text-sm text-gray-500">No shows found for "{query}"</p>
			</div>
		{:else if results.length === 0 && query.trim().length < 2}
			<div class="flex flex-col items-center justify-center px-6 py-16 text-center">
				<p class="text-sm text-gray-400">Type at least 2 characters to search</p>
			</div>
		{:else}
			<ul>
				{#each results as show (show.tvmazeId)}
					{@const isSubscribed = subscribedSet.has(show.tvmazeId)}
					<li class="flex items-center gap-3 border-b border-gray-100 px-4 py-3 last:border-0">
						<!-- Thumbnail -->
						<div class="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-gray-100">
							{#if show.image}
								<img src={show.image} alt={show.name} class="h-full w-full object-cover" />
							{:else}
								<div
									class="flex h-full w-full items-center justify-center bg-primary-100 text-sm font-bold text-primary-700"
								>
									{showInitials(show.name)}
								</div>
							{/if}
						</div>

						<!-- Info -->
						<div class="min-w-0 flex-1">
							<p class="truncate text-sm font-semibold text-gray-900">{show.name}</p>
							<p class="truncate text-xs text-gray-400">
								{show.network} · {show.status}
								{#if show.premiered}
									· {show.premiered.slice(0, 4)}
								{/if}
							</p>
						</div>

						<!-- Subscribe button -->
						<button
							type="button"
							class="shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 {isSubscribed
								? 'bg-gray-100 text-gray-500 ring-1 ring-gray-200'
								: 'bg-primary-500 text-white hover:bg-primary-600'}"
							disabled={isSubscribed || busyId === show.tvmazeId}
							onclick={() => subscribe(show)}
						>
							{#if isSubscribed}
								✓ Subscribed
							{:else if busyId === show.tvmazeId}
								Adding…
							{:else}
								Subscribe
							{/if}
						</button>
					</li>
				{/each}
			</ul>
		{/if}
	</div>
</section>
