<script lang="ts">
  import type { PageProps } from './$types';
  import { DateTime } from 'luxon';
  import { goto } from '$app/navigation';

  import CalendarGrid from '$lib/components/CalendarGrid.svelte';
  import AgendaList from '$lib/components/AgendaList.svelte';
  import ShowSearch from '$lib/components/ShowSearch.svelte';
  import SubscribedShows from '$lib/components/SubscribedShows.svelte';

  const { data }: PageProps = $props();

  let view = $state<'agenda' | 'month'>('agenda');

  // month coming from server, always "YYYY-MM-DD" at start-of-month
  const monthStart = $derived.by(() => DateTime.fromISO(data.month ?? '').startOf('month'));

  async function setMonth(next: DateTime) {
    const nextMonthIso = next.startOf('month').toISODate();
    if (!nextMonthIso) return;

    // Update query param, triggers +page.server.ts load() without a full refresh
    await goto(`?month=${nextMonthIso}`, { keepFocus: true, noScroll: true });
  }

  function prevMonth() {
    return setMonth(monthStart.minus({ months: 1 }));
  }

  function nextMonth() {
    return setMonth(monthStart.plus({ months: 1 }));
  }

  function goToToday() {
    return setMonth(DateTime.now());
  }
</script>

<div class="mx-auto max-w-6xl p-4">
  <div class="grid gap-4 md:grid-cols-[280px_1fr]">
    <div class="hidden md:block">
      <SubscribedShows shows={data.subscribedShows} />
    </div>

    <main class="space-y-4">
      <ShowSearch subscribedTvmazeIds={data.subscribedTvmazeIds} />

      <!-- Toggle + Month Nav -->
      <div class="flex flex-wrap items-center gap-2">
        <button
          class="rounded px-3 py-2 text-sm font-medium border
            {view === 'agenda'
              ? 'bg-gray-900 text-white border-gray-900'
              : 'bg-white text-gray-800'}"
          onclick={() => (view = 'agenda')}
        >
          Next 14 days
        </button>

        <button
          class="rounded px-3 py-2 text-sm font-medium border
            {view === 'month'
              ? 'bg-gray-900 text-white border-gray-900'
              : 'bg-white text-gray-800'}"
          onclick={() => (view = 'month')}
        >
          Month
        </button>

        {#if view === 'month'}
          <div class="ml-auto flex items-center gap-2">
            <button class="rounded border px-3 py-2 text-sm hover:bg-gray-50" onclick={prevMonth}>
              ←
            </button>

            <div class="min-w-36 text-center text-sm font-semibold">
              {monthStart.toFormat('LLLL yyyy')}
            </div>

            <button class="rounded border px-3 py-2 text-sm hover:bg-gray-50" onclick={nextMonth}>
              →
            </button>

            <button class="rounded border px-3 py-2 text-sm hover:bg-gray-50" onclick={goToToday}>
              Today
            </button>
          </div>
        {/if}
      </div>

      {#if view === 'agenda'}
        <AgendaList events={data.agendaEvents} />
      {:else}
        <!-- ✅ Pass server month into CalendarGrid -->
        <CalendarGrid events={data.monthEvents} month={data.month} />
      {/if}
    </main>
  </div>
</div>
