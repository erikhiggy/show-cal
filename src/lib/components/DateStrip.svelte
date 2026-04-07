<script lang="ts">
	import { DateTime } from 'luxon';

	interface DateStripProps {
		days: string[];
		datesWithEpisodes: Set<string>;
		today: string;
	}

	const { days, datesWithEpisodes, today }: DateStripProps = $props();

	function scrollToDay(date: string) {
		document.getElementById(`day-${date}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
	}
</script>

<div class="sticky top-0 z-10 overflow-x-auto border-b border-gray-200 bg-white">
	<ul class="flex gap-1 px-3 py-2">
		{#each days as date (date)}
			{@const isToday = date === today}
			{@const hasEpisodes = datesWithEpisodes.has(date)}
			{@const dt = DateTime.fromISO(date)}

			<li>
				<button
					type="button"
					aria-label="Go to {dt.toFormat('cccc, LLLL d')}"
					class="flex w-10 flex-col items-center rounded-xl py-1.5 transition-colors {isToday
						? 'bg-primary-500 text-white'
						: 'text-gray-600 hover:bg-gray-100'}"
					onclick={() => scrollToDay(date)}
				>
					<span class="text-[10px] font-medium uppercase tracking-wide opacity-80">
						{dt.toFormat('ccc')}
					</span>
					<span class="text-sm font-semibold leading-tight">
						{dt.day}
					</span>
					<div class="mt-0.5 h-1.5 w-1.5">
						{#if hasEpisodes}
							<div
								class="h-full w-full rounded-full {isToday ? 'bg-white/70' : 'bg-primary-400'}"
							></div>
						{/if}
					</div>
				</button>
			</li>
		{/each}
	</ul>
</div>
