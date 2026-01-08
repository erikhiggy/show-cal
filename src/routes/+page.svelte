<script lang="ts">
  import CalendarGrid from '$lib/components/CalendarGrid.svelte';
  import ShowSearch from '$lib/components/ShowSearch.svelte';
  import SubscribedShows from '$lib/components/SubscribedShows.svelte';
  
	import type { PageProps } from './$types';
  const { data }: PageProps = $props();
</script>

<div class="mx-auto max-w-6xl p-4">
  <div class="grid gap-4 md:grid-cols-[280px_1fr]">
    <SubscribedShows shows={data.subscribedShows} />

    <main>
      <ShowSearch subscribedTvmazeIds={data.subscribedTvmazeIds} />
      <CalendarGrid events={data.events} />
    </main>
  </div>
</div>
