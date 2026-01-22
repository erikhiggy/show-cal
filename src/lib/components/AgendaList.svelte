<script lang="ts">
	import { DateTime } from 'luxon';
	import { Drawer, Listgroup, ListgroupItem } from 'flowbite-svelte';
	import DayDetailsSheet from '$lib/components/DayDetailsSheet.svelte';
	import { lockBodyScroll } from '$lib/utils';

	type AgendaEvent = {
		date: string;
		label: string;
		showId: string;
		showName: string;
		season?: number;
		number?: number;
	};

	const { events } = $props<{ events: AgendaEvent[] }>();

	const grouped = $derived.by(() => {
		const map = new Map<string, AgendaEvent[]>();
		for (const e of events ?? []) {
			const arr = map.get(e.date) ?? [];
			arr.push(e);
			map.set(e.date, arr);
		}
		return Array.from(map.entries()); // [ [date, events[]], ... ]
	});

	const today = DateTime.now().toISODate();

	// Bottom sheet state
	let sheetOpen = $state(false);
	let selectedDate = $state<string | null>(null);
	let selectedEvents = $state<AgendaEvent[]>([]);

	function openDay(date: string, items: AgendaEvent[]) {
		selectedDate = date;
		selectedEvents = items;
		sheetOpen = true;
	}

	$effect(() => {
		lockBodyScroll(sheetOpen);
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
							>{items.length} item{items.length === 1 ? '' : 's'}</span
						>
					</div>
				</button>
				{#each items.slice(0, 2) as e (e.showId + e.label)}
					<ListgroupItem class="px-3 py-2">
						<div class="min-w-0">
							<p>{e.showName}</p>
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
