import { describe, expect, it } from 'vitest';
import { buildCells, colorFor, dotsFor } from './calendar';

describe('buildCells', () => {
	it('always returns 42 cells', () => {
		for (const m of ['2026-02-01', '2026-08-01', '2026-11-01', '2028-02-15']) {
			expect(buildCells(m)).toHaveLength(42);
		}
	});

	it('starts on the 1st when the month begins on a Sunday (Nov 2026)', () => {
		const cells = buildCells('2026-11-09');
		expect(cells[0]).toEqual({ iso: '2026-11-01', day: 1, inMonth: true });
	});

	it('pads with the previous month when it begins on a Saturday (Aug 2026)', () => {
		const cells = buildCells('2026-08-01');
		expect(cells[0]).toEqual({ iso: '2026-07-26', day: 26, inMonth: false });
		expect(cells[6]).toEqual({ iso: '2026-08-01', day: 1, inMonth: true });
	});

	it('marks only the target month as inMonth, including leap day', () => {
		const inMonth = buildCells('2028-02-10').filter((c) => c.inMonth);
		expect(inMonth).toHaveLength(29);
		expect(inMonth.at(-1)!.iso).toBe('2028-02-29');
	});

	it('is Sunday-first: every 7th cell is a Sunday', () => {
		const cells = buildCells('2026-03-01');
		for (let i = 0; i < 42; i += 7) {
			expect(new Date(cells[i]!.iso + 'T12:00:00').getDay()).toBe(0);
		}
	});
});

describe('colorFor / dotsFor', () => {
	it('is stable per show id', () => {
		expect(colorFor('abc')).toBe(colorFor('abc'));
	});

	it('shows at most 3 dots, one per show, and counts the rest', () => {
		const items = ['a', 'a', 'b', 'c', 'd', 'e'].map((showId) => ({ showId }));
		const { colors, extra } = dotsFor(items);
		expect(colors).toHaveLength(3);
		expect(extra).toBe(3); // 6 episodes - 3 dots
	});

	it('returns nothing for an empty day', () => {
		expect(dotsFor([])).toEqual({ colors: [], extra: 0 });
	});
});
