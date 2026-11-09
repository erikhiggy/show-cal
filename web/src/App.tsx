import { useState } from 'react';
import { DateTime } from 'luxon';
import { useCalendar } from './api/hooks';
import { useMediaQuery, DESKTOP_QUERY } from './lib/useMediaQuery';
import { useMonthParam } from './lib/useMonthParam';
import { BottomNav, Sidebar, TopTabs, type Tab } from './components/Nav';
import { CalendarView } from './components/CalendarView';
import { ScheduleView } from './components/ScheduleView';
import { SearchView } from './components/SearchView';
import { ShowsView } from './components/ShowsView';

export function App() {
	const [{ tab: selectedTab, viaKeyboard }, setNav] = useState<{ tab: Tab; viaKeyboard: boolean }>({
		tab: 'schedule',
		viaKeyboard: false
	});
	const setTab = (tab: Tab, viaKeyboard = false) => setNav({ tab, viaKeyboard });
	const isDesktop = useMediaQuery(DESKTOP_QUERY);
	// There is no Shows tab on desktop (the sidebar lists shows), so if the window is
	// widened while it is selected, show Schedule instead of an empty panel. The stored
	// choice is kept, so narrowing the window again returns to Shows.
	const tab: Tab = isDesktop && selectedTab === 'shows' ? 'schedule' : selectedTab;
	const [monthParam, setMonth] = useMonthParam();
	const { data, error, isPending, isPlaceholderData, refetch } = useCalendar(monthParam);

	let content;
	if (isPending) {
		content = <p className="p-6 text-sm text-gray-400">Loading…</p>;
	} else if (error) {
		content = (
			<div className="p-6 text-sm">
				<p className="font-medium text-gray-900">Couldn't load your calendar.</p>
				<p className="mt-1 text-gray-500">{error.message}</p>
				<button
					type="button"
					className="mt-3 rounded-lg bg-primary-500 px-3 py-1.5 font-medium text-white hover:bg-primary-600"
					onClick={() => refetch()}
				>
					Retry
				</button>
			</div>
		);
	} else if (tab === 'schedule') {
		content = <ScheduleView events={data.agendaEvents} today={data.today} />;
	} else if (tab === 'calendar') {
		// Anchor on the requested month (falling back to the server's current one),
		// and only show events once they belong to that month.
		const month = monthParam ?? data.month;
		const matches = !isPlaceholderData && DateTime.fromISO(data.month).hasSame(DateTime.fromISO(month), 'month');
		content = (
			<CalendarView
				month={month}
				events={matches ? data.monthEvents : []}
				loading={!matches}
				today={data.today}
				onMonthChange={setMonth}
			/>
		);
	} else if (tab === 'shows') {
		content = <ShowsView shows={data.subscribedShows} />;
	} else {
		content = <SearchView subscribedTvmazeIds={data.subscribedTvmazeIds} autoFocus={!viaKeyboard} />;
	}

	return (
		<>
			<div className="flex h-dvh overflow-hidden bg-gray-50">
				{isDesktop && (
					<Sidebar shows={data?.subscribedShows} failed={!!error} onSearchClick={() => setTab('search')} />
				)}
				<div className="flex min-w-0 flex-1 flex-col">
					{isDesktop && <TopTabs tab={tab} onTabChange={setTab} />}
					<main className={`flex-1 overflow-y-auto ${isDesktop ? '' : 'pb-16'}`} id="main-content">
						<div role="tabpanel" id={`tabpanel-${tab}`} aria-labelledby={`tab-${tab}`} className="h-full">
							{content}
						</div>
					</main>
				</div>
			</div>
			{!isDesktop && <BottomNav tab={tab} onTabChange={setTab} />}
		</>
	);
}
