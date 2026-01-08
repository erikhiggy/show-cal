<script lang="ts">
  import { invalidateAll } from '$app/navigation';

  type SubscribedShow = {
    id: string;
    tvmazeId: number;
    name: string;
    status: string;
    network?: string | null;
    platform?: string | null;
    imageUrl?: string | null;
  };

  const { shows } = $props<{ shows: SubscribedShow[] }>();

  let busyShowId = $state<string | null>(null);
  let errorMsg = $state<string | null>(null);

  async function unsubscribe(showId: string) {
    errorMsg = null;
    busyShowId = showId;

    try {
      const res = await fetch('/api/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showId })
      });

      if (!res.ok) throw new Error('Unsubscribe failed');

      await invalidateAll();
    } catch {
      errorMsg = 'Failed to unsubscribe';
    } finally {
      busyShowId = null;
    }
  }
</script>

<aside class="rounded border bg-white p-3">
  <div class="mb-2 text-sm font-semibold text-gray-700">Subscribed shows</div>

  {#if errorMsg}
    <p class="mb-2 text-sm text-red-600">{errorMsg}</p>
  {/if}

  {#if shows.length === 0}
    <p class="text-sm text-gray-500">No subscriptions yet.</p>
  {:else}
    <ul class="space-y-2">
      {#each shows as show (show.id)}
        <li class="flex items-center justify-between gap-3 rounded border p-2">
          <div class="min-w-0">
            <div class="truncate text-sm font-medium">{show.name}</div>
            <div class="text-xs text-gray-500">
              {(show.platform ?? show.network ?? 'Unknown')} • {show.status}
            </div>
          </div>

          <button
            class="rounded border px-2 py-1 text-xs hover:bg-gray-50 disabled:opacity-50"
            disabled={busyShowId === show.id}
            onclick={() => unsubscribe(show.id)}
          >
            {busyShowId === show.id ? '…' : 'Unsubscribe'}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</aside>
