<script lang="ts">
	import { Drawer, Listgroup, ListgroupItem, type DrawerProps } from 'flowbite-svelte';
	import { DateTime } from 'luxon';

	type CalendarEvent = {
		date: string;
		label: string;
		showId: string;
		showName: string;
		airTime: string | null;
		season?: number;
		number?: number;
	};

	interface DayDetailsSheetProps extends DrawerProps {
		date: string | null;
		events: CalendarEvent[];
	}

	let { open = $bindable(false), date, events }: DayDetailsSheetProps = $props();
</script>

<Drawer placement="bottom" bind:open transitionParams={{ duration: 100 }}>
	<div>
		<h1 class="mb-4">Episodes</h1>
		<div class="max-h-100 overflow-y-scroll">
			{#if !date}
				<p class="text-sm text-gray-500">No day selected.</p>
			{:else if events.length === 0}
				<p class="text-sm text-gray-500">No episodes on this day.</p>
			{:else}
				<Listgroup>
					{#each events as e (e.showId + e.label)}
						<ListgroupItem class="flex flex-col items-start gap-1">
							<div class="flex gap-2">
								<p class="truncate text-sm font-semibold">{e.showName}</p>
								{#if e.airTime}
									-
									<p>{DateTime.fromISO(e.airTime).toLocaleString(DateTime.TIME_SIMPLE)}</p>
								{/if}
							</div>
							<div>
								{#if e.season && e.number}
									<p class="text-gray-500">S{e.season}E{e.number} • {e.label}</p>
								{/if}
							</div>
						</ListgroupItem>
					{/each}
				</Listgroup>
			{/if}
		</div>
	</div>
</Drawer>
