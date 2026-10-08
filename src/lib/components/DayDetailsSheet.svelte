<script lang="ts">
	import { DateTime } from 'luxon';
	import type { Event } from '$lib/types';
	import BottomSheet from './BottomSheet.svelte';
	import EpisodeCard from './EpisodeCard.svelte';

	interface DayDetailsSheetProps {
		open: boolean;
		date: string | null;
		events: Event[];
		onClose: () => void;
	}

	const { open, date, events, onClose }: DayDetailsSheetProps = $props();

	const title = $derived(date ? DateTime.fromISO(date).toFormat('cccc, LLLL d') : '');

	const sorted = $derived(
		[...events].sort((a, b) => {
			if (!a.airTime) return 1;
			if (!b.airTime) return -1;
			return a.airTime.localeCompare(b.airTime);
		})
	);
</script>

<BottomSheet {open} {title} {onClose}>
	{#if sorted.length === 0}
		<p class="py-6 text-center text-sm text-gray-500">No episodes airing.</p>
	{:else}
		<div class="space-y-2">
			{#each sorted as event (`${event.showId}-${event.label}`)}
				<EpisodeCard
					showName={event.showName}
					label={event.label}
					season={event.season}
					number={event.number}
					airTime={event.airTime}
					runtime={event.runtime}
					imageUrl={event.imageUrl}
				/>
			{/each}
		</div>
	{/if}
</BottomSheet>
