<script lang="ts">
  import { DateTime } from 'luxon';
  import BottomSheet from '$lib/components/BottomSheet.svelte';

  type CalendarEvent = {
    date: string; // YYYY-MM-DD
    label: string;
    showId: string;
    showName: string;
    season?: number;
    number?: number;
  };

  const { open, date, events, onClose } = $props<{
    open: boolean;
    date: string | null;
    events: CalendarEvent[];
    onClose: () => void;
  }>();

  const title = $derived.by(() => {
    if (!date) return '';
    return DateTime.fromISO(date).toFormat('cccc, LLL d');
  });
</script>

<BottomSheet open={open} title={title} onClose={onClose}>
  {#if !date}
    <p class="text-sm text-gray-500">No day selected.</p>
  {:else if events.length === 0}
    <p class="text-sm text-gray-500">No episodes on this day.</p>
  {:else}
    <ul class="divide-y rounded border">
      {#each events as e (e.showId + e.label)}
        <li class="p-3">
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="truncate text-sm font-semibold">{e.showName}</div>
              <div class="truncate text-sm text-gray-700">
                {#if e.season != null && e.number != null}
                  <span class="text-gray-500">S{e.season}E{e.number} • </span>
                {/if}
                {e.label}
              </div>
            </div>
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</BottomSheet>
