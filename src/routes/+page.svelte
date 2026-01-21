<script lang="ts">
	import type { PageProps } from './$types';
	import { DateTime } from 'luxon';
	import { ButtonGroup, Button, Drawer } from 'flowbite-svelte';
	import { CloseCircleOutline } from 'flowbite-svelte-icons';
	import { goto } from '$app/navigation';

	import CalendarGrid from '$lib/components/CalendarGrid.svelte';
	import AgendaList from '$lib/components/AgendaList.svelte';
	import ShowSearch from '$lib/components/ShowSearch.svelte';
	import SubscribedShows from '$lib/components/SubscribedShows.svelte';

	const { data }: PageProps = $props();

	let view = $state<'agenda' | 'month'>('agenda');
	let showModal = $state(false);

	const monthStart = $derived.by(() => DateTime.fromISO(data.month ?? '').startOf('month'));

	async function setMonth(next: DateTime) {
		const nextMonthIso = next.startOf('month').toISODate();
		if (!nextMonthIso) return;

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

<div class="mx-auto max-w-8xl p-4">
	<div class="grid gap-4 md:grid-cols-[280px_1fr]">
		<div class="hidden md:block">
			<SubscribedShows shows={data.subscribedShows} />
		</div>

		<main class="space-y-4">
			<ShowSearch subscribedTvmazeIds={data.subscribedTvmazeIds} />
			{#if data.subscribedShows.length > 0}<Button
					class="w-full md:hidden"
					outline
					onclick={() => (showModal = true)}>View subscribed shows</Button
				>{/if}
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
			</div>

			{#if view === 'agenda'}
				<AgendaList events={data.agendaEvents} />
			{:else}
				<CalendarGrid
					navProps={{
						onGoToToday: goToToday,
						onNextMonth: nextMonth,
						onPrevMonth: prevMonth
					}}
					events={data.monthEvents}
					month={data.month}
				/>
			{/if}
			<Drawer placement="bottom" bind:open={showModal} transitionParams={{ duration: 100 }}>
				<div class="bg-white w-full h-full flex flex-col p-2 gap-2">
					<SubscribedShows shows={data.subscribedShows} />
				</div>
			</Drawer>
		</main>
	</div>
</div>
