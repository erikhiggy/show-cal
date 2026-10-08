<script lang="ts">
	import { DateTime } from 'luxon';
	import { SvelteMap } from 'svelte/reactivity';
	import type { Event } from '$lib/types';
	import DateStrip from './DateStrip.svelte';
	import EpisodeCard from './EpisodeCard.svelte';

	interface ScheduleViewProps {
		events: Event[];
		today: string;
	}

	const { events, today }: ScheduleViewProps = $props();

	const days = $derived(
		Array.from({ length: 14 }, (_, i) => DateTime.fromISO(today).plus({ days: i }).toISODate()!)
	);

	const grouped = $derived.by(() => {
		const map = new SvelteMap<string, Event[]>();
		for (const e of events) {
			const arr = map.get(e.date) ?? [];
			arr.push(e);
			map.set(e.date, arr);
		}
		return map;
	});

	const datesWithEpisodes = $derived(new Set(events.map((e) => e.date)));

	function sortedEpisodes(items: Event[]) {
		return [...items].sort((a, b) => {
			if (!a.airTime) return 1;
			if (!b.airTime) return -1;
			return a.airTime.localeCompare(b.airTime);
		});
	}

	$effect(() => {
		document.getElementById(`day-${today}`)?.scrollIntoView({ block: 'start' });
	});
</script>

<section aria-label="Schedule">
	<h1 class="sr-only">Schedule</h1>

	<DateStrip {days} {datesWithEpisodes} {today} />

	{#if events.length === 0}
		<div class="flex flex-col items-center justify-center px-6 py-24 text-center">
			<div
				class="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-100 text-primary-500"
			>
				<svg
					class="h-8 w-8"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="1.5"
					aria-hidden="true"
				>
					<path
						stroke-linecap="round"
						stroke-linejoin="round"
						d="M6 20.25h12m-7.5-3v3m3-3v3m-10.125-3h17.25c.621 0 1.125-.504 1.125-1.125V4.875c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125Z"
					/>
				</svg>
			</div>
			<p class="text-base font-semibold text-gray-900">Nothing coming up</p>
			<p class="mt-1 text-sm text-gray-500">
				Search for shows and subscribe to see upcoming episodes here.
			</p>
		</div>
	{:else}
		<div class="pb-6">
			{#each days as date (date)}
				{@const items = grouped.get(date) ?? []}
				{@const isToday = date === today}
				{@const dt = DateTime.fromISO(date)}

				<div id="day-{date}" class="scroll-mt-14 {isToday ? 'bg-primary-50/60' : ''}">
					<!-- Day heading -->
					<div class="px-4 pb-1 pt-4">
						<h2
							class="text-xs font-semibold uppercase tracking-widest {isToday
								? 'text-primary-600'
								: 'text-gray-400'}"
						>
							{isToday ? 'Today' : dt.toFormat('cccc, LLLL d')}
						</h2>
					</div>

					<!-- Episodes or empty -->
					{#if items.length === 0}
						<p class="px-4 pb-4 text-sm text-gray-300">Nothing airing</p>
					{:else}
						<div class="space-y-2 px-4 pb-4">
							{#each sortedEpisodes(items) as event (`${event.showId}-${event.label}`)}
								<EpisodeCard
									showName={event.showName}
									label={event.label}
									season={event.season}
									number={event.number}
									airTime={event.airTime}
									runtime={event.runtime}
									imageUrl={event.imageUrl}
								/>
							{/each}
						</div>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
</section>
