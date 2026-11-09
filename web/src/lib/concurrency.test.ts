import { describe, expect, it } from 'vitest';
import { mapWithConcurrency } from './concurrency';
import { initials } from './format';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('mapWithConcurrency', () => {
	it('never exceeds the limit and keeps input order', async () => {
		let active = 0;
		let peak = 0;
		const out = await mapWithConcurrency([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
			active++;
			peak = Math.max(peak, active);
			await sleep(5 * (8 - n)); // finish out of order
			active--;
			return n * 10;
		});
		expect(peak).toBe(3);
		expect(out.map((r) => (r.ok ? r.value : null))).toEqual([10, 20, 30, 40, 50, 60, 70]);
	});

	it('a failure does not abort the others', async () => {
		const out = await mapWithConcurrency([1, 2, 3], 2, async (n) => {
			if (n === 2) throw new Error('boom');
			return n;
		});
		expect(out.map((r) => r.ok)).toEqual([true, false, true]);
	});

	it('handles empty input and limits larger than the list', async () => {
		expect(await mapWithConcurrency([], 3, async () => 1)).toEqual([]);
		const out = await mapWithConcurrency([1], 10, async (n) => n);
		expect(out).toEqual([{ ok: true, value: 1 }]);
	});
});

describe('initials', () => {
	it('uses the first two words, uppercased', () => {
		expect(initials('The Real Housewives')).toBe('TR');
		expect(initials('9-1-1')).toBe('9');
		expect(initials('masterchef')).toBe('M');
	});
	it('ignores extra whitespace', () => {
		expect(initials('  The   Pitt ')).toBe('TP');
	});
});
