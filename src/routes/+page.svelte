<script lang="ts">
	import type { PageProps } from './$types';

	import ScheduleView from '$lib/components/ScheduleView.svelte';
	import CalendarView from '$lib/components/CalendarView.svelte';
	import ShowsView from '$lib/components/ShowsView.svelte';
	import SearchView from '$lib/components/SearchView.svelte';
	import BottomNav from '$lib/components/BottomNav.svelte';
	import Sidebar from '$lib/components/Sidebar.svelte';
	import Toast from '$lib/components/Toast.svelte';

	const { data }: PageProps = $props();

	type Tab = 'schedule' | 'calendar' | 'shows' | 'search';
	let tab = $state<Tab>('schedule');
</script>

<svelte:head>
	<title>show-cal</title>
</svelte:head>

<div class="flex h-dvh overflow-hidden bg-gray-50">
	<!-- Desktop sidebar -->
	<Sidebar shows={data.subscribedShows} onSearchClick={() => (tab = 'search')} />

	<!-- Main content -->
	<main class="flex-1 overflow-y-auto pb-16 md:pb-0" id="main-content">
		{#if tab === 'schedule'}
			<div role="tabpanel" id="tabpanel-schedule" aria-labelledby="tab-schedule">
				<ScheduleView events={data.agendaEvents} today={data.today} />
			</div>
		{/if}

		{#if tab === 'calendar'}
			<div role="tabpanel" id="tabpanel-calendar" aria-labelledby="tab-calendar" class="h-full">
				<CalendarView events={data.monthEvents} month={data.month} today={data.today} />
			</div>
		{/if}

		{#if tab === 'shows'}
			<div role="tabpanel" id="tabpanel-shows" aria-labelledby="tab-shows" class="md:hidden h-full">
				<ShowsView shows={data.subscribedShows} />
			</div>
		{/if}

		{#if tab === 'search'}
			<div role="tabpanel" id="tabpanel-search" aria-labelledby="tab-search" class="h-full">
				<SearchView subscribedTvmazeIds={data.subscribedTvmazeIds} />
			</div>
		{/if}
	</main>
</div>

<!-- Mobile bottom nav -->
<BottomNav {tab} onTabChange={(t) => (tab = t)} />

<!-- Toast notifications -->
<Toast />
