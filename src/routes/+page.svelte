<script lang="ts">
  import CalendarGrid from '$lib/components/CalendarGrid.svelte';
  export let data;
</script>

<CalendarGrid
  eventsByDate={data.eventsByDate}
/>
