<script lang="ts">
	import { DateTime } from 'luxon';
	import { SvelteMap } from 'svelte/reactivity';
	import { Listgroup, ListgroupItem } from 'flowbite-svelte';
	import DayDetailsSheet from '$lib/components/DayDetailsSheet.svelte';
	import type { Event } from '$lib/types';

	interface AgendaListProps {
		events: Event[];
	}

	const { events }: AgendaListProps = $props();

	const grouped = $derived.by(() => {
		const map = new SvelteMap<string, Event[]>();
		for (const e of events ?? []) {
			const arr = map.get(e.date) ?? [];
			arr.push(e);
			map.set(e.date, arr);
		}
		return Array.from(map.entries());
	});

	const today = DateTime.now().toISODate();

	// Bottom sheet state
	let sheetOpen = $state(false);
	let selectedDate = $state<string | null>(null);
	let selectedEvents = $state<Event[]>([]);

	function openDay(date: string, items: Event[]) {
		selectedDate = date;
		selectedEvents = items;
		sheetOpen = true;
	}

	$effect(() => {
		if (!sheetOpen) return;

		const scrollY = window.scrollY;
		document.body.style.position = 'fixed';
		document.body.style.top = `-${scrollY}px`;
		document.body.style.width = '100%';

		return () => {
			document.body.style.position = '';
			document.body.style.top = '';
			document.body.style.width = '';
			window.scrollTo(0, scrollY);
		};
	});
</script>

<div class="space-y-3">
	{#if !events || events.length === 0}
		<p class="text-sm text-gray-500">No episodes in the next 14 days.</p>
	{:else}
		{#each grouped as [date, items] (date)}
			<Listgroup>
				<button
					class="w-full text-left flex flex-row items-center justify-between px-3 py-2"
					onclick={() => openDay(date, items)}
				>
					<p>{DateTime.fromISO(date).toFormat('ccc, LLL d')}</p>
					<div class="flex items-center gap-2">
						{#if date === today}
							<span class="rounded bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-700"
								>Today</span
							>
						{/if}
						<span class="text-xs text-gray-500"
							>{items.length} episode{items.length === 1 ? '' : 's'}</span
						>
					</div>
				</button>
				{#each items
					.sort((a, b) => DateTime.fromISO(a.airTime!).toUnixInteger() - DateTime.fromISO(b.airTime!).toUnixInteger())
					.slice(0, 2) as e (e.showId + e.label)}
					<ListgroupItem class="px-3 py-2">
						<div class="min-w-0">
							{#if e.airTime}
								<div class="flex gap-2">
									<p>{e.showName}</p>
									-
									<p>{DateTime.fromISO(e.airTime).toLocaleString(DateTime.TIME_SIMPLE)}</p>
								</div>
							{/if}
							<p>
								{#if e.season != null && e.number != null}
									S{e.season}E{e.number} •
								{/if}
								{e.label}
							</p>
						</div>
					</ListgroupItem>
				{/each}
			</Listgroup>
		{/each}
	{/if}
</div>

<DayDetailsSheet bind:open={sheetOpen} date={selectedDate} events={selectedEvents} />
