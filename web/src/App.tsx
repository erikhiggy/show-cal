import { useState } from 'react';
import { DateTime } from 'luxon';
import { useCalendar } from './api/hooks';
import { useMonthParam } from './lib/useMonthParam';
import { BottomNav, Sidebar, type Tab } from './components/Nav';
import { CalendarView } from './components/CalendarView';
import { ScheduleView } from './components/ScheduleView';
import { SearchView } from './components/SearchView';
import { ShowsView } from './components/ShowsView';

export function App() {
	const [tab, setTab] = useState<Tab>('schedule');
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
		// The desktop sidebar already lists shows, so this tab is mobile-only.
		content = (
			<div className="h-full md:hidden">
				<ShowsView shows={data.subscribedShows} />
			</div>
		);
	} else {
		content = <SearchView subscribedTvmazeIds={data.subscribedTvmazeIds} />;
	}

	return (
		<>
			<div className="flex h-dvh overflow-hidden bg-gray-50">
				<Sidebar shows={data?.subscribedShows} failed={!!error} onSearchClick={() => setTab('search')} />
				<main className="flex-1 overflow-y-auto pb-16 md:pb-0" id="main-content">
					<div role="tabpanel" id={`tabpanel-${tab}`} aria-labelledby={`tab-${tab}`} className="h-full">
						{content}
					</div>
				</main>
			</div>
			<BottomNav tab={tab} onTabChange={setTab} />
		</>
	);
}
