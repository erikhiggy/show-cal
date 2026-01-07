<script lang="ts">
  import { DateTime } from 'luxon';
  import type { CalendarEvent } from '$lib/types';
  import { goto } from '$app/navigation';

  /* Props */
  const { events } = $props<{
    events: CalendarEvent[];
  }>();

  /* State */
  const today = DateTime.now().toISODate();

  let currentMonth = $state(
    DateTime.now().startOf('month')
  );

  function goToMonth(offset: number) {
  const nextMonth = currentMonth.plus({ months: offset });
  currentMonth = nextMonth;

  // Push new URL so server sees it
  goto(`?month=${nextMonth.toISODate()}`, { replaceState: true });
}

  const eventsByDate = $derived.by(() => {
  const map: Record<string, CalendarEvent[]> = {};

  for (const event of events ?? []) {
    if (!map[event.date]) {
      map[event.date] = [];
    }
    map[event.date].push(event);
  }

  return map;
});

  /* Derived calendar weeks */
  const weeks = $derived.by(() => {
    const firstOfMonth = currentMonth;
    const startDate = firstOfMonth.minus({
      days: firstOfMonth.weekday % 7
    });

    const lastOfMonth = firstOfMonth.endOf('month');
    const endDate = lastOfMonth.plus({
      days: 6 - (lastOfMonth.weekday % 7)
    });
    

    const calendar: {
      date: DateTime;
      events: CalendarEvent[];
    }[][] = [];

    let current = startDate;
    let week: {
      date: DateTime;
      events: CalendarEvent[];
    }[] = [];

    while (current <= endDate) {
      const dateStr = current.toISODate()!;
      week.push({
        date: current,
        events: eventsByDate[dateStr] ?? []
      });

      if (week.length === 7) {
        calendar.push(week);
        week = [];
      }

      current = current.plus({ days: 1 });
    }

    return calendar;
  });
</script>

<div>
  <div class="flex items-center justify-between mb-2">
  <button onclick={() => goToMonth(-1)}>←</button>

  <h1 class="text-lg font-semibold">
    {currentMonth.monthLong} {currentMonth.year}
  </h1>

  <button onclick={() => goToMonth(1)}>→</button>
</div>

  <!-- Weekday headers -->
  <div class="grid grid-cols-7 text-center font-semibold pb-2 mb-2">
    <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div>
    <div>Thu</div><div>Fri</div><div>Sat</div>
  </div>

  <!-- Calendar grid -->
  <div class="grid grid-rows-6 grid-cols-7 gap-1">
    {#each weeks as week}
      {#each week as day}
        <div
          class="border border-gray-200 h-24 p-1 flex flex-col bg-white hover:bg-gray-50"
        >
          <div
            class={`text-sm font-medium ${
              day.date.toISODate() === today
                ? 'text-blue-600'
                : 'text-gray-700'
            }`}
          >
            {day.date.day}
          </div>

          <div class="flex flex-col mt-1 overflow-hidden flex-1">
            {#each day.events as event (event.showId + event.label)}
              <span
                class="bg-blue-100 text-blue-800 text-xs rounded px-1 py-0.5 mb-0.5 truncate"
              >
                {event.label} – {event.showName}
              </span>
            {/each}
          </div>
        </div>
      {/each}
    {/each}
  </div>
</div>
