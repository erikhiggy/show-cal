<script lang="ts">
  import { DateTime } from 'luxon';
  import DayDetailsSheet from '$lib/components/DayDetailsSheet.svelte';

  type CalendarEvent = {
    date: string; // YYYY-MM-DD
    label: string;
    showId: string;
    showName: string;
    season?: number;
    number?: number;
  };

  const { events, month } = $props<{ events: CalendarEvent[]; month: string | null; }>();

  const today = DateTime.now().toISODate();

  // Map events by date for fast lookup
  const eventsByDate = $derived.by(() => {
    const map: Record<string, CalendarEvent[]> = {};
    for (const e of events ?? []) {
      if (!map[e.date]) map[e.date] = [];
      map[e.date].push(e);
    }
    return map;
  });

  // Current month display (for Month view this can stay "now" for MVP,
  // or you can pass the month in as a prop later if you want navigation)
  const monthStart = $derived.by(() => DateTime.fromISO(month).startOf('month'));

  // Build Sunday-first grid for the month
  const weeks = $derived.by(() => {
    const firstOfMonth = monthStart;
    const startDate = firstOfMonth.minus({ days: firstOfMonth.weekday % 7 });
    const lastOfMonth = firstOfMonth.endOf('month');
    const endDate = lastOfMonth.plus({ days: 6 - (lastOfMonth.weekday % 7) });

    let current = startDate;
    const calendar: { date: DateTime; events: CalendarEvent[]; inMonth: boolean }[][] = [];
    let week: { date: DateTime; events: CalendarEvent[]; inMonth: boolean }[] = [];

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
  let selectedEvents = $state<CalendarEvent[]>([]);

  function openDay(dayIso: string) {
    selectedDate = dayIso;
    selectedEvents = eventsByDate[dayIso] ?? [];
    sheetOpen = true;
  }

  function closeSheet() {
    sheetOpen = false;
  }
</script>

<div>
  <h1 class="mb-2 text-lg font-semibold">
    {monthStart.monthLong} {monthStart.year}
  </h1>

  <!-- Weekday headers -->
  <div class="grid grid-cols-7 text-center font-semibold pb-2 mb-2">
    <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div>
    <div>Thu</div><div>Fri</div><div>Sat</div>
  </div>

  <!-- Calendar grid -->
  <div class="grid grid-rows-6 grid-cols-7 gap-1">
    {#each weeks as week}
      {#each week as day}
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

          <div class={`mt-1 flex flex-col overflow-hidden flex-1 ${day.inMonth ? '' : 'opacity-50'}`}>
            {#each day.events.slice(0, 2) as event (event.showId + event.label)}
              <span class="bg-blue-100 text-blue-800 text-xs rounded px-1 py-0.5 mb-0.5 truncate">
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

<DayDetailsSheet
  open={sheetOpen}
  date={selectedDate}
  events={selectedEvents}
  onClose={closeSheet}
/>
