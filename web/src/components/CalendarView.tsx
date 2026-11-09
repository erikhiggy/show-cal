import { useCallback, useMemo, useState } from 'react';
import { DateTime } from 'luxon';
import type { Event } from '../api/client';
import { buildCells, dotsFor } from '../lib/calendar';
import { groupByDate } from '../lib/events';
import { DayDetailsSheet } from './DayDetailsSheet';

interface Props {
	/** Requested month (any ISO date in it). The grid anchors on this, not on the data. */
	month: string;
	/** Events for `month`; empty while that month is still loading. */
	events: Event[];
	/** True while `events` are stale or not yet loaded for `month`. */
	loading: boolean;
	today: string;
	onMonthChange: (iso: string) => void;
}

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

function NavButton({ label, onClick, path }: { label: string; onClick: () => void; path: string }) {
	return (
		<button
			type="button"
			aria-label={label}
			className="flex h-9 w-9 items-center justify-center rounded-full text-gray-500 hover:bg-gray-100 hover:text-gray-900"
			onClick={onClick}
		>
			<svg
				className="h-5 w-5"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="2"
				aria-hidden="true"
			>
				<path strokeLinecap="round" strokeLinejoin="round" d={path} />
			</svg>
		</button>
	);
}

export function CalendarView({ month, events, loading, today, onMonthChange }: Props) {
	const anchor = DateTime.fromISO(month).startOf('month');
	const cells = useMemo(() => buildCells(month), [month]);
	const byDate = useMemo(() => groupByDate(events), [events]);

	const [selected, setSelected] = useState<string | null>(null);
	const closeSheet = useCallback(() => setSelected(null), []);

	const go = (dt: DateTime) => onMonthChange(dt.startOf('month').toISODate()!);

	return (
		<section aria-label="Calendar" className="flex h-full flex-col">
			<header className="sticky top-0 z-10 border-b border-gray-100 bg-white">
				<div className="flex items-center justify-between px-4 py-3">
					<h1 className="text-lg font-semibold text-gray-900">{anchor.toFormat('LLLL yyyy')}</h1>
					<div className="flex items-center gap-1">
						<NavButton
							label="Previous month"
							path="M15.75 19.5 8.25 12l7.5-7.5"
							onClick={() => go(anchor.minus({ months: 1 }))}
						/>
						<button
							type="button"
							className="rounded-full px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900"
							onClick={() => go(DateTime.fromISO(today))}
						>
							Today
						</button>
						<NavButton
							label="Next month"
							path="m8.25 4.5 7.5 7.5-7.5 7.5"
							onClick={() => go(anchor.plus({ months: 1 }))}
						/>
					</div>
				</div>
				<div className="grid grid-cols-7 px-2 pb-2 text-center text-[11px] font-semibold uppercase tracking-wider text-gray-400">
					{WEEKDAYS.map((wd, i) => (
						<div key={i}>{wd}</div>
					))}
				</div>
			</header>

			<div
				aria-busy={loading}
				className={`grid grid-cols-7 gap-px bg-gray-100 px-px transition-opacity ${
					loading ? 'opacity-50' : ''
				}`}
			>
				{cells.map((cell) => {
					const items = byDate.get(cell.iso) ?? [];
					const { colors, extra } = dotsFor(items);
					const hasEvents = items.length > 0;
					const isToday = cell.iso === today;
					return (
						<button
							key={cell.iso}
							type="button"
							aria-label={`${DateTime.fromISO(cell.iso).toFormat('cccc, LLLL d')}${
								hasEvents ? `, ${items.length} episodes` : ''
							}`}
							disabled={!hasEvents}
							onClick={() => setSelected(cell.iso)}
							className={`relative flex aspect-square flex-col items-center justify-start bg-white p-1 text-sm transition-colors hover:bg-gray-50 disabled:cursor-default ${
								cell.inMonth ? 'text-gray-900' : 'text-gray-300'
							} ${hasEvents ? 'cursor-pointer' : ''}`}
						>
							<span
								className={`mt-0.5 flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
									isToday ? 'bg-primary-500 font-semibold text-white' : ''
								}`}
							>
								{cell.day}
							</span>
							{hasEvents && (
								<div className="mt-auto flex items-center gap-0.5 pb-1">
									{colors.map((c, i) => (
										<span key={i} className={`h-1.5 w-1.5 rounded-full ${c}`} />
									))}
									{extra > 0 && (
										<span className="ml-0.5 text-[9px] font-semibold leading-none text-gray-400">
											+{extra}
										</span>
									)}
								</div>
							)}
						</button>
					);
				})}
			</div>

			<p className="px-4 pb-4 pt-3 text-center text-xs text-gray-400">
				Tap a day with episodes to see details
			</p>

			<DayDetailsSheet date={selected} events={selected ? (byDate.get(selected) ?? []) : []} onClose={closeSheet} />
		</section>
	);
}
