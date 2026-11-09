import { DateTime } from 'luxon';

export interface Cell {
	iso: string;
	day: number;
	inMonth: boolean;
}

/**
 * The 6x7 (Sunday-first) grid of days for the month containing `month`
 * (any ISO date). Always 42 cells so the grid height doesn't jump.
 */
export function buildCells(month: string): Cell[] {
	const anchor = DateTime.fromISO(month).startOf('month');
	const offset = anchor.weekday % 7; // luxon: Mon=1..Sun=7 -> Sun=0..Sat=6
	const start = anchor.minus({ days: offset });
	return Array.from({ length: 42 }, (_, i) => {
		const dt = start.plus({ days: i });
		return { iso: dt.toISODate()!, day: dt.day, inMonth: dt.month === anchor.month };
	});
}

// Tailwind only sees complete class names, so keep these as literals.
const PALETTE = [
	'bg-primary-500',
	'bg-secondary-500',
	'bg-emerald-500',
	'bg-amber-500',
	'bg-violet-500',
	'bg-rose-500',
	'bg-cyan-500',
	'bg-lime-500'
];

/** Stable colour per show id. */
export function colorFor(showId: string): string {
	let hash = 0;
	for (let i = 0; i < showId.length; i++) hash = (hash * 31 + showId.charCodeAt(i)) | 0;
	return PALETTE[Math.abs(hash) % PALETTE.length]!;
}

/** Up to 3 distinct-show dots for a day, plus a count of the remaining episodes. */
export function dotsFor(items: { showId: string }[]): { colors: string[]; extra: number } {
	const seen = new Set<string>();
	const colors: string[] = [];
	for (const e of items) {
		if (seen.has(e.showId)) continue;
		seen.add(e.showId);
		colors.push(colorFor(e.showId));
		if (colors.length >= 3) break;
	}
	return { colors, extra: Math.max(0, items.length - colors.length) };
}
