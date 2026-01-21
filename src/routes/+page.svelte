<script lang="ts">
	import type { PageProps } from './$types';
	import { DateTime } from 'luxon';
	import CircleX from '@lucide/svelte/icons/circle-x';
	import { ButtonGroup, Button } from 'flowbite-svelte';
	import { goto } from '$app/navigation';

	import CalendarGrid from '$lib/components/CalendarGrid.svelte';
	import AgendaList from '$lib/components/AgendaList.svelte';
	import ShowSearch from '$lib/components/ShowSearch.svelte';
	import SubscribedShows from '$lib/components/SubscribedShows.svelte';

	const { data }: PageProps = $props();

	let view = $state<'agenda' | 'month'>('agenda');
	let showModal = $state(false);

	// month coming from server, always "YYYY-MM-DD" at start-of-month
	const monthStart = $derived.by(() => DateTime.fromISO(data.month ?? '').startOf('month'));

	async function setMonth(next: DateTime) {
		const nextMonthIso = next.startOf('month').toISODate();
		if (!nextMonthIso) return;

		// Update query param, triggers +page.server.ts load() without a full refresh
		await goto(`?month=${nextMonthIso}`, { keepFocus: true, noScroll: true });
	}

	function prevMonth() {
		return setMonth(monthStart.minus({ months: 1 }));
	}

	function nextMonth() {
		return setMonth(monthStart.plus({ months: 1 }));
	}

	function goToToday() {
		return setMonth(DateTime.now());
	}
</script>

<div class="mx-auto max-w-6xl p-4">
	<div class="grid gap-4 md:grid-cols-[280px_1fr]">
		<div class="hidden md:block">
			<SubscribedShows shows={data.subscribedShows} />
		</div>

		<main class="space-y-4">
			<ShowSearch subscribedTvmazeIds={data.subscribedTvmazeIds} />

			<!-- Toggle + Month Nav -->
			<div class="flex flex-wrap items-center gap-2">
				<ButtonGroup class="w-full md:w-auto" role="group" aria-label="View switch">
					<Button
						pill
						color={view === 'agenda' ? 'primary' : 'alternative'}
						onclick={() => (view = 'agenda')}
						class="flex-1 md:flex-none"
					>
						Next 14 days
					</Button>

					<Button
						pill
						color={view === 'month' ? 'primary' : 'alternative'}
						onclick={() => (view = 'month')}
						class="flex-1 md:flex-none"
					>
						Month
					</Button>
				</ButtonGroup>

				{#if view === 'month'}
					<div class="ml-auto flex items-center gap-2">
						<button class="rounded border px-3 py-2 text-sm hover:bg-gray-50" onclick={prevMonth}>
							←
						</button>

						<div class="min-w-36 text-center text-sm font-semibold">
							{monthStart.toFormat('LLLL yyyy')}
						</div>

						<button class="rounded border px-3 py-2 text-sm hover:bg-gray-50" onclick={nextMonth}>
							→
						</button>

						<button class="rounded border px-3 py-2 text-sm hover:bg-gray-50" onclick={goToToday}>
							Today
						</button>
					</div>
				{/if}
			</div>

			{#if view === 'agenda'}
				<AgendaList events={data.agendaEvents} />
			{:else}
				<CalendarGrid events={data.monthEvents} month={data.month} />
			{/if}
			{#if showModal}
				<div class="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
					<div class="bg-white w-full h-full flex flex-col p-2">
						<CircleX class="mb-2" onclick={() => (showModal = false)} />
						<SubscribedShows shows={data.subscribedShows} />
					</div>
				</div>
			{/if}
		</main>
	</div>
</div>
