import { DateTime } from 'luxon';
import type { Event } from '../api/client';
import { byAirTime } from '../lib/events';
import { BottomSheet } from './BottomSheet';
import { EpisodeCard } from './EpisodeCard';

interface Props {
	date: string | null;
	events: Event[];
	onClose: () => void;
}

export function DayDetailsSheet({ date, events, onClose }: Props) {
	const title = date ? DateTime.fromISO(date).toFormat('cccc, LLLL d') : '';
	return (
		<BottomSheet open={date !== null} title={title} onClose={onClose}>
			{events.length === 0 ? (
				<p className="py-6 text-center text-sm text-gray-500">No episodes airing.</p>
			) : (
				<div className="space-y-2">
					{[...events].sort(byAirTime).map((e) => (
						<EpisodeCard key={e.tvmazeId} event={e} />
					))}
				</div>
			)}
		</BottomSheet>
	);
}
