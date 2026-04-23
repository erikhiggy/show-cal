<script lang="ts">
	import { DateTime } from 'luxon';
	import { SvelteMap } from 'svelte/reactivity';
	import { goto } from '$app/navigation';
	import type { Event } from '$lib/types';
	import DayDetailsSheet from './DayDetailsSheet.svelte';

	interface CalendarViewProps {
		events: Event[];
		month: string;
	}

	const { events, month }: CalendarViewProps = $props();

	const today = DateTime.now().toISODate()!;
	const monthAnchor = $derived(DateTime.fromISO(month).startOf('month'));
	const monthLabel = $derived(monthAnchor.toFormat('LLLL yyyy'));

	const eventsByDate = $derived.by(() => {
		const map = new SvelteMap<string, Event[]>();
		for (const e of events) {
			const arr = map.get(e.date) ?? [];
			arr.push(e);
			map.set(e.date, arr);
		}
		return map;
	});

	const cells = $derived.by(() => {
		const firstWeekday = monthAnchor.weekday % 7; // Sun=0..Sat=6 (luxon: Mon=1..Sun=7)
		const start = monthAnchor.minus({ days: firstWeekday });
		return Array.from({ length: 42 }, (_, i) => {
			const dt = start.plus({ days: i });
			return {
				iso: dt.toISODate()!,
				day: dt.day,
				inMonth: dt.month === monthAnchor.month
			};
		});
	});

	const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

	// Stable color per showId
	const palette = [
		'bg-primary-500',
		'bg-secondary-500',
		'bg-emerald-500',
		'bg-amber-500',
		'bg-violet-500',
		'bg-rose-500',
		'bg-cyan-500',
		'bg-lime-500'
	];
	function colorFor(showId: string) {
		let hash = 0;
		for (let i = 0; i < showId.length; i++) hash = (hash * 31 + showId.charCodeAt(i)) | 0;
		return palette[Math.abs(hash) % palette.length];
	}

	function dotsFor(date: string) {
		const items = eventsByDate.get(date) ?? [];
		const seen = new Set<string>();
		const colors: string[] = [];
		for (const e of items) {
			if (seen.has(e.showId)) continue;
			seen.add(e.showId);
			colors.push(colorFor(e.showId));
			if (colors.length >= 3) break;
		}
		return { colors, extra: Math.max(0, items.length - colors.length) };
	}

	async function setMonth(next: DateTime) {
		const iso = next.startOf('month').toISODate();
		await goto(`?month=${iso}`, { keepFocus: true, noScroll: true });
	}

	let selectedDate = $state<string | null>(null);
	const selectedEvents = $derived(selectedDate ? (eventsByDate.get(selectedDate) ?? []) : []);
	const sheetOpen = $derived(selectedDate !== null);
</script>

<section aria-label="Calendar" class="flex h-full flex-col">
	<!-- Sticky header -->
	<header class="sticky top-0 z-10 border-b border-gray-100 bg-white">
		<div class="flex items-center justify-between px-4 py-3">
			<h1 class="text-lg font-semibold text-gray-900">{monthLabel}</h1>
			<div class="flex items-center gap-1">
				<button
					type="button"
					aria-label="Previous month"
					class="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900"
					onclick={() => setMonth(monthAnchor.minus({ months: 1 }))}
				>
					<svg
						class="h-5 w-5"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						aria-hidden="true"
					>
						<path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5 8.25 12l7.5-7.5" />
					</svg>
				</button>
				<button
					type="button"
					class="rounded-full px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900"
					onclick={() => setMonth(DateTime.now())}
				>
					Today
				</button>
				<button
					type="button"
					aria-label="Next month"
					class="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900"
					onclick={() => setMonth(monthAnchor.plus({ months: 1 }))}
				>
					<svg
						class="h-5 w-5"
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						aria-hidden="true"
					>
						<path stroke-linecap="round" stroke-linejoin="round" d="m8.25 4.5 7.5 7.5-7.5 7.5" />
					</svg>
				</button>
			</div>
		</div>

		<div
			class="grid grid-cols-7 px-2 pb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-gray-400"
		>
			{#each weekdays as wd, i (i)}
				<div>{wd}</div>
			{/each}
		</div>
	</header>

	<!-- Grid -->
	<div class="grid grid-cols-7 gap-px bg-gray-100 px-px">
		{#each cells as cell (cell.iso)}
			{@const { colors, extra } = dotsFor(cell.iso)}
			{@const isToday = cell.iso === today}
			{@const hasEvents = colors.length > 0}
			<button
				type="button"
				aria-label={`${DateTime.fromISO(cell.iso).toFormat('cccc, LLLL d')}${hasEvents ? `, ${(eventsByDate.get(cell.iso) ?? []).length} episodes` : ''}`}
				class="relative flex aspect-square flex-col items-center justify-start bg-white p-1 text-sm transition-colors hover:bg-gray-50 disabled:cursor-default
					{cell.inMonth ? 'text-gray-900' : 'text-gray-300'}
					{hasEvents ? 'cursor-pointer' : ''}"
				disabled={!hasEvents}
				onclick={() => (selectedDate = cell.iso)}
			>
				<span
					class="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium
						{isToday ? 'bg-primary-500 font-semibold text-white' : ''}"
				>
					{cell.day}
				</span>

				{#if hasEvents}
					<div class="mt-auto flex items-center gap-0.5 pb-1">
						{#each colors as c, i (i)}
							<span class="h-1.5 w-1.5 rounded-full {c}"></span>
						{/each}
						{#if extra > 0}
							<span class="ml-0.5 text-[9px] font-semibold leading-none text-gray-400"
								>+{extra}</span
							>
						{/if}
					</div>
				{/if}
			</button>
		{/each}
	</div>

	<!-- Legend / hint -->
	<p class="px-4 pb-4 pt-3 text-center text-xs text-gray-400">
		Tap a day with episodes to see details
	</p>
</section>

<DayDetailsSheet
	open={sheetOpen}
	date={selectedDate}
	events={selectedEvents}
	onClose={() => (selectedDate = null)}
/>
