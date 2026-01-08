<script lang="ts">
  import { invalidateAll } from '$app/navigation';

  const { subscribedTvmazeIds = [] } = $props<{
    subscribedTvmazeIds?: number[]
  }>();


  const subscribedSet = $derived.by(() => new Set<number>(subscribedTvmazeIds));

  let query = $state('');
  let timeout: NodeJS.Timeout | undefined = $state();
  let results = $state<any[]>([]);
  let loading = $state(false);
  let error = $state<string | null>(null);

  async function search(query: string) {
    error = null;

    if (query.trim().length < 2) {
      reset()
      return;
    }

    try {
      const res = await fetch(
        `/api/search/shows?q=${encodeURIComponent(query)}`
      );

      if (!res.ok) {
        throw new Error('Search failed');
      }

      results = await res.json();
    } catch (e) {
      error = 'Failed to search shows';
    } finally {
      loading = false;
    }
  }

  async function subscribe(show: {
    tvmazeId: number;
    name: string;
    status: string;
    network: string;
  }) {
    error = null;

    if (subscribedSet.has(show.tvmazeId)) {
      return;
    }

    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tvmazeId: show.tvmazeId,
          name: show.name,
          status: show.status,
          network: show.network,
        })
      });

      if (!res.ok) {
        throw new Error('Subscribe failed');
      }

      await invalidateAll();

      query = '';
      reset();
    } catch (e) {
      error = 'Failed to subscribe to show';
    }
  }

  const reset = () => {
    results = [];
    loading = false;
  }

  const handleSearch = () => {
    loading = true;
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => search(query), 500);
  }
</script>

<div class="mb-6">
  <input
    class="w-full rounded border px-3 py-2"
    placeholder="Search shows..."
    bind:value={query}
    oninput={handleSearch}
  />

  {#if loading}
    <p class="mt-2 text-sm text-gray-500">Searching…</p>
  {/if}

  {#if error}
    <p class="mt-2 text-sm text-red-600">{error}</p>
  {/if}

  <ul class="mt-3 space-y-2">
    {#each results as show (show.tvmazeId)}
      {@const isSubscribed = subscribedSet.has(show.tvmazeId)}

      <li class="flex items-center justify-between rounded border p-3">
        <div class="min-w-0">
          <div class="truncate font-medium">{show.name}</div>
          <div class="text-sm text-gray-500">
            {show.network} • {show.status}
          </div>
        </div>

        <button
          class="ml-4 rounded px-3 py-1 text-white disabled:opacity-50
                 {isSubscribed ? 'bg-gray-400' : 'bg-blue-600 hover:bg-blue-700'}"
          disabled={isSubscribed}
          onclick={() => subscribe(show)}
        >
          {isSubscribed ? 'Subscribed' : 'Subscribe'}
        </button>
      </li>
    {/each}
  </ul>
</div>
