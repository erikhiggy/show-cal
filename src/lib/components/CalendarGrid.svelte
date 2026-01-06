<script lang="ts">
  import { DateTime } from 'luxon';
  import type { CalendarEvent } from '$lib/types';

  export let eventsByDate: Record<string, CalendarEvent[]>;

  let weeks: { date: DateTime; events: CalendarEvent[] }[][] = [];

  const today = DateTime.now().toISODate(); // e.g., "2026-01-05"

  function buildCalendar() {
    const now = DateTime.now();
    const year = now.year;
    const month = now.month;

    const firstOfMonth = DateTime.local(year, month, 1);
    const startDate = firstOfMonth.minus({ days: firstOfMonth.weekday % 7 });
    const lastOfMonth = firstOfMonth.endOf('month');
    const endDate = lastOfMonth.plus({ days: (6 - (lastOfMonth.weekday % 7)) });

    let current = startDate;
    const calendar = [];
    let week = [];

    while (current <= endDate) {
      const dateStr = current.toISODate()!;
      week.push({ date: current, events: eventsByDate[dateStr] ?? [] });

      if (week.length === 7) {
        calendar.push(week);
        week = [];
      }
      current = current.plus({ days: 1 });
    }

    weeks = calendar;
  }

  buildCalendar();
</script>

<div class="max-w-4xl mx-auto mt-6">
  <h1>{DateTime.now().monthLong} {DateTime.now().year}</h1>
  <!-- Weekday headers -->
  <div class="grid grid-cols-7 text-center font-semibold border-b border-gray-300 pb-2 mb-2">
    <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div>
    <div>Thu</div><div>Fri</div><div>Sat</div>
  </div>

  <!-- Calendar grid -->
  <div class="grid grid-rows-6 grid-cols-7 gap-1">
    {#each weeks as week}
      {#each week as day}
        <div
          class="border border-gray-200 h-24 p-1 flex flex-col justify-start bg-white hover:bg-gray-50 cursor-pointer"
        >
          {#if day.date}
            <div class={`text-sm font-medium ${day.date.toISODate() === today ? 'text-blue-600' : 'text-gray-700'}`}>
              {day.date.day}
            </div>

            <div class="flex flex-col mt-1 overflow-hidden flex-1">
              {#each day.events as event (event.showId + event.label)}
                <span class="bg-blue-100 text-blue-800 text-xs rounded px-1 py-0.5 mb-0.5 truncate">
                  {event.label} - {event.showName}
                </span>
              {/each}
            </div>
          {/if}
        </div>
      {/each}
    {/each}
  </div>
</div>
