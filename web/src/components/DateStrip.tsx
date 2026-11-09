import { DateTime } from 'luxon';

interface Props {
	days: string[];
	datesWithEpisodes: Set<string>;
	today: string;
}

function scrollToDay(date: string) {
	document.getElementById(`day-${date}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export function DateStrip({ days, datesWithEpisodes, today }: Props) {
	return (
		<div className="sticky top-0 z-10 overflow-x-auto border-b border-gray-200 bg-white">
			<ul className="flex gap-1 px-3 py-2">
				{days.map((date) => {
					const isToday = date === today;
					const dt = DateTime.fromISO(date);
					return (
						<li key={date}>
							<button
								type="button"
								aria-label={`Go to ${dt.toFormat('cccc, LLLL d')}`}
								className={`flex w-10 flex-col items-center rounded-xl py-1.5 transition-colors ${
									isToday ? 'bg-primary-500 text-white' : 'text-gray-600 hover:bg-gray-100'
								}`}
								onClick={() => scrollToDay(date)}
							>
								<span className="text-[10px] font-medium uppercase tracking-wide opacity-80">
									{dt.toFormat('ccc')}
								</span>
								<span className="text-sm font-semibold leading-tight">{dt.day}</span>
								<div className="mt-0.5 h-1.5 w-1.5">
									{datesWithEpisodes.has(date) && (
										<div
											className={`h-full w-full rounded-full ${
												isToday ? 'bg-white/70' : 'bg-primary-400'
											}`}
										/>
									)}
								</div>
							</button>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
