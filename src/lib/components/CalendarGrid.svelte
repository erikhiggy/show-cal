<script lang="ts">
	import { DateTime } from 'luxon';
	import DayDetailsSheet from '$lib/components/DayDetailsSheet.svelte';
	import CalendarNav from './CalendarNav.svelte';

	type Event = {
		date: string;
		label: string;
		showId: string;
		showName: string;
		airTime: string | null;
		season?: number;
		number?: number;
	};

	interface CalendarGridProps {
		events: Event[];
		month: string | null;
		navProps: {
			onNextMonth: () => void;
			onPrevMonth: () => void;
			onGoToToday: () => void;
		};
	}

	const { events, month, navProps }: CalendarGridProps = $props();

	const today = DateTime.now().toISODate();

	const eventsByDate = $derived.by(() => {
		const map: Record<string, Event[]> = {};
		for (const e of events ?? []) {
			if (!map[e.date]) map[e.date] = [];
			map[e.date].push(e);
		}
		return map;
	});

	const monthStart = $derived.by(() => DateTime.fromISO(month ?? '').startOf('month'));

	// Build Sunday-first grid for the month
	const weeks = $derived.by(() => {
		const firstOfMonth = monthStart;
		const startDate = firstOfMonth.minus({ days: firstOfMonth.weekday % 7 });
		const lastOfMonth = firstOfMonth.endOf('month');
		const endDate = lastOfMonth.plus({ days: 6 - (lastOfMonth.weekday % 7) });

		let current = startDate;
		const calendar: { date: DateTime; events: Event[]; inMonth: boolean }[][] = [];
		let week: { date: DateTime; events: Event[]; inMonth: boolean }[] = [];

		while (current <= endDate) {
			const dateStr = current.toISODate()!;
			week.push({
				date: current,
				events: eventsByDate[dateStr] ?? [],
				inMonth: current.month === firstOfMonth.month
			});

			if (week.length === 7) {
				calendar.push(week);
				week = [];
			}

			current = current.plus({ days: 1 });
		}

		return calendar;
	});

	// Bottom sheet state
	let sheetOpen = $state(false);
	let selectedDate = $state<string | null>(null);
	let selectedEvents = $state<Event[]>([]);

	function openDay(dayIso: string) {
		selectedDate = dayIso;
		selectedEvents = eventsByDate[dayIso] ?? [];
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

<div>
	<CalendarNav {...navProps} monthAndYear="{monthStart.monthLong} {monthStart.year}" />

	<!-- Weekday headers -->
	<div class="grid grid-cols-7 text-center font-semibold pb-2 mb-2">
		<div>Sun</div>
		<div>Mon</div>
		<div>Tue</div>
		<div>Wed</div>
		<div>Thu</div>
		<div>Fri</div>
		<div>Sat</div>
	</div>

	<!-- Calendar grid -->
	<div class="grid grid-rows-6 grid-cols-7 gap-1">
		{#each weeks as week (week[0].date.toISODate())}
			{#each week as day (day.date.toISODate())}
				{@const dayIso = day.date.toISODate()!}
				{@const isToday = dayIso === today}
				{@const hasEvents = day.events.length > 0}

				<button
					type="button"
					class="
            border border-gray-200 h-24 p-1 flex flex-col bg-white hover:bg-gray-50 text-left
            focus:outline-none focus:ring-2 focus:ring-blue-500
          "
					onclick={() => openDay(dayIso)}
				>
					<div class="flex items-center justify-between">
						<div class={`text-sm font-medium ${isToday ? 'text-blue-600' : 'text-gray-700'}`}>
							{day.date.day}
						</div>

						{#if hasEvents}
							<span class="text-[10px] rounded bg-gray-100 px-1.5 py-0.5 text-gray-700">
								{day.events.length}
							</span>
						{/if}
					</div>

					<div
						class={`mt-1 flex flex-col overflow-hidden flex-1 ${day.inMonth ? '' : 'opacity-50'}`}
					>
						{#each day.events
							.sort((a, b) => DateTime.fromISO(a.airTime!).toUnixInteger() - DateTime.fromISO(b.airTime!).toUnixInteger())
							.slice(0, 2) as event (event.showId + event.label)}
							<span
								class="bg-primary-100 text-primary-800 text-xs rounded px-1 py-0.5 mb-0.5 truncate"
							>
								{event.showName}
							</span>
						{/each}

						{#if day.events.length > 2}
							<span class="text-xs text-gray-500">+{day.events.length - 2} more</span>
						{/if}
					</div>
				</button>
			{/each}
		{/each}
	</div>
</div>

<DayDetailsSheet bind:open={sheetOpen} date={selectedDate} events={selectedEvents} />
