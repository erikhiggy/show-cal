<script lang="ts">
	import { DateTime } from 'luxon';
	import { Button, Card, Listgroup, ListgroupItem } from 'flowbite-svelte';
	import DayDetailsSheet from '$lib/components/DayDetailsSheet.svelte';

	type AgendaEvent = {
		date: string; // YYYY-MM-DD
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

	function closeSheet() {
		sheetOpen = false;
	}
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
							<span class="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700"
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
			<!-- <section class="rounded border bg-white">
				<button
					class="w-full text-left flex items-center justify-between border-b px-3 py-2"
					onclick={() => openDay(date, items)}
				>
					<div class="text-sm font-semibold text-gray-800">
						{DateTime.fromISO(date).toFormat('ccc, LLL d')}
					</div>
					<div class="flex items-center gap-2">
						{#if date === today}
							<span class="rounded bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700"
								>Today</span
							>
						{/if}
						<span class="text-xs text-gray-500"
							>{items.length} item{items.length === 1 ? '' : 's'}</span
						>
					</div>
				</button>

				<ul class="divide-y">
					{#each items.slice(0, 2) as e (e.showId + e.label)}
						<li class="px-3 py-2">
							<div class="min-w-0">
								<div class="truncate text-sm font-medium">{e.showName}</div>
								<div class="truncate text-xs text-gray-600">
									{#if e.season != null && e.number != null}
										S{e.season}E{e.number} •
									{/if}
									{e.label}
								</div>
							</div>
						</li>
					{/each}

					{#if items.length > 2}
						<li class="px-3 py-2 text-sm text-gray-600">
							+{items.length - 2} more
						</li>
					{/if}
				</ul>
			</section> -->
		{/each}
	{/if}
</div>

<DayDetailsSheet
	open={sheetOpen}
	date={selectedDate}
	events={selectedEvents}
	onClose={closeSheet}
/>
