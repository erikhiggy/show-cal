import { useEffect, useMemo } from 'react';
import { DateTime } from 'luxon';
import type { Event } from '../api/client';
import { DateStrip } from './DateStrip';
import { EpisodeCard } from './EpisodeCard';

interface Props {
	events: Event[];
	today: string;
}

// Episodes without an air time sort last.
function byAirTime(a: Event, b: Event) {
	if (!a.airTime) return 1;
	if (!b.airTime) return -1;
	return a.airTime.localeCompare(b.airTime);
}

export function ScheduleView({ events, today }: Props) {
	const days = useMemo(
		() => Array.from({ length: 14 }, (_, i) => DateTime.fromISO(today).plus({ days: i }).toISODate()!),
		[today]
	);

	const grouped = useMemo(() => {
		const map = new Map<string, Event[]>();
		for (const e of events) map.set(e.date, [...(map.get(e.date) ?? []), e]);
		return map;
	}, [events]);

	const datesWithEpisodes = useMemo(() => new Set(events.map((e) => e.date)), [events]);

	useEffect(() => {
		document.getElementById(`day-${today}`)?.scrollIntoView({ block: 'start' });
	}, [today]);

	return (
		<section aria-label="Schedule">
			<h1 className="sr-only">Schedule</h1>
			<DateStrip days={days} datesWithEpisodes={datesWithEpisodes} today={today} />

			{events.length === 0 ? (
				<div className="flex flex-col items-center justify-center px-6 py-24 text-center">
					<p className="text-base font-semibold text-gray-900">Nothing coming up</p>
					<p className="mt-1 text-sm text-gray-500">
						Search for shows and subscribe to see upcoming episodes here.
					</p>
				</div>
			) : (
				<div className="pb-6">
					{days.map((date) => {
						const items = grouped.get(date) ?? [];
						const isToday = date === today;
						return (
							<div
								key={date}
								id={`day-${date}`}
								className={`scroll-mt-14 ${isToday ? 'bg-primary-50/60' : ''}`}
							>
								<div className="px-4 pb-1 pt-4">
									<h2
										className={`text-xs font-semibold uppercase tracking-widest ${
											isToday ? 'text-primary-600' : 'text-gray-400'
										}`}
									>
										{isToday ? 'Today' : DateTime.fromISO(date).toFormat('cccc, LLLL d')}
									</h2>
								</div>
								{items.length === 0 ? (
									<p className="px-4 pb-4 text-sm text-gray-300">Nothing airing</p>
								) : (
									<div className="space-y-2 px-4 pb-4">
										{[...items].sort(byAirTime).map((e) => (
											<EpisodeCard key={e.tvmazeId} event={e} />
										))}
									</div>
								)}
							</div>
						);
					})}
				</div>
			)}
		</section>
	);
}
