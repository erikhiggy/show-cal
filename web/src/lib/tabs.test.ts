import { describe, expect, it } from 'vitest';
import { nextTabIndex } from './tabs';

describe('nextTabIndex', () => {
	it('moves right and wraps from the last tab to the first', () => {
		expect(nextTabIndex('ArrowRight', 0, 3)).toBe(1);
		expect(nextTabIndex('ArrowRight', 2, 3)).toBe(0);
	});

	it('moves left and wraps from the first tab to the last', () => {
		expect(nextTabIndex('ArrowLeft', 2, 3)).toBe(1);
		expect(nextTabIndex('ArrowLeft', 0, 3)).toBe(2);
	});

	it('Home and End jump to the ends', () => {
		expect(nextTabIndex('Home', 2, 4)).toBe(0);
		expect(nextTabIndex('End', 0, 4)).toBe(3);
	});

	it('ignores other keys (so Tab, Enter, letters keep their normal behaviour)', () => {
		for (const k of ['Tab', 'Enter', ' ', 'a', 'ArrowUp', 'ArrowDown']) {
			expect(nextTabIndex(k, 1, 3)).toBeNull();
		}
	});

	it('handles a single tab and an empty list', () => {
		expect(nextTabIndex('ArrowRight', 0, 1)).toBe(0);
		expect(nextTabIndex('ArrowLeft', 0, 1)).toBe(0);
		expect(nextTabIndex('ArrowRight', 0, 0)).toBeNull();
	});
});
