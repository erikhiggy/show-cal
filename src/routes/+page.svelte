<script lang="ts">
  import CalendarGrid from '$lib/components/CalendarGrid.svelte';
  import ShowSearch from '$lib/components/ShowSearch.svelte';
	import type { PageProps } from './$types';
  const { data }: PageProps = $props();
</script>

<div class="max-w-7xl m-auto mt-4">
  <ShowSearch />
  <CalendarGrid events={data.events} />
</div>
