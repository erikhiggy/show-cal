<script lang="ts">
  import CalendarGrid from '$lib/components/CalendarGrid.svelte';
  export let data; // comes from +page.server.ts
</script>

<CalendarGrid
  eventsByDate={data.eventsByDate}
/>
