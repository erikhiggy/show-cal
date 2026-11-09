import { DateTime } from 'luxon';
import type { Event } from '../api/client';

function formatRuntime(runtime: number | null): string | null {
	if (!runtime) return null;
	const hours = Math.floor(runtime / 60);
	const minutes = runtime % 60;
	if (hours === 0) return `${minutes}m`;
	return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

export function EpisodeCard({ event }: { event: Event }) {
	const { showName, label, season, number, airTime, runtime, imageUrl } = event;

	// airTime is a full ISO timestamp; fromISO + local formatting shows it in
	// the viewer's timezone.
	const time = airTime ? DateTime.fromISO(airTime).toLocaleString(DateTime.TIME_SIMPLE) : null;
	const duration = formatRuntime(runtime);
	const initials = showName
		.split(' ')
		.slice(0, 2)
		.map((w) => w[0])
		.join('')
		.toUpperCase();

	return (
		<div className="flex items-center gap-3 rounded-xl bg-white p-3 shadow-sm ring-1 ring-gray-100">
			<div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-100">
				{imageUrl ? (
					<img src={imageUrl} alt={showName} className="h-full w-full object-cover" />
				) : (
					<div className="flex h-full w-full items-center justify-center bg-primary-100 text-sm font-bold text-primary-700">
						{initials}
					</div>
				)}
			</div>

			<div className="min-w-0 flex-1">
				<p className="truncate text-sm font-semibold text-gray-900">{showName}</p>
				<p className="truncate text-sm text-gray-500">{label}</p>
				<div className="mt-1 flex flex-wrap items-center gap-1.5">
					<span className="rounded bg-primary-100 px-1.5 py-0.5 text-xs font-medium text-primary-700">
						S{season}E{number}
					</span>
					{time && <span className="text-xs text-gray-400">{time}</span>}
					{duration && (
						<>
							{time && (
								<span className="text-xs text-gray-300" aria-hidden="true">
									·
								</span>
							)}
							<span className="text-xs text-gray-400">{duration}</span>
						</>
					)}
				</div>
			</div>
		</div>
	);
}
