<script lang="ts">
	import { DateTime } from 'luxon';

	interface EpisodeCardProps {
		showName: string;
		label: string;
		season?: number | null;
		number?: number | null;
		airTime: string | null;
		runtime?: number | null;
		imageUrl?: string | null;
	}

	const { showName, label, season, number, airTime, runtime, imageUrl }: EpisodeCardProps =
		$props();

	const formattedTime = $derived(
		airTime ? DateTime.fromISO(airTime).toLocaleString(DateTime.TIME_SIMPLE) : null
	);

	const formattedRuntime = $derived.by(() => {
		if (!runtime) return null;
		const hours = Math.floor(runtime / 60);
		const minutes = runtime % 60;
		if (hours === 0) return `${minutes}m`;
		return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
	});

	const initials = $derived(
		showName
			.split(' ')
			.slice(0, 2)
			.map((w) => w[0])
			.join('')
			.toUpperCase()
	);

	const episodeBadge = $derived(season != null && number != null ? `S${season}E${number}` : null);
</script>

<div class="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-gray-100">
	<!-- Thumbnail -->
	<div class="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-100">
		{#if imageUrl}
			<img src={imageUrl} alt={showName} class="h-full w-full object-cover" />
		{:else}
			<div
				class="flex h-full w-full items-center justify-center bg-primary-100 text-sm font-bold text-primary-700"
			>
				{initials}
			</div>
		{/if}
	</div>

	<!-- Info -->
	<div class="min-w-0 flex-1">
		<p class="truncate text-sm font-semibold text-gray-900">{showName}</p>
		<p class="truncate text-sm text-gray-500">{label}</p>
		<div class="mt-1 flex flex-wrap items-center gap-1.5">
			{#if episodeBadge}
				<span class="rounded bg-primary-100 px-1.5 py-0.5 text-xs font-medium text-primary-700">
					{episodeBadge}
				</span>
			{/if}
			{#if formattedTime}
				<span class="text-xs text-gray-400">{formattedTime}</span>
			{/if}
			{#if formattedRuntime}
				{#if formattedTime}
					<span class="text-xs text-gray-300" aria-hidden="true">·</span>
				{/if}
				<span class="text-xs text-gray-400">{formattedRuntime}</span>
			{/if}
		</div>
	</div>
</div>
