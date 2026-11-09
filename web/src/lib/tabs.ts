/**
 * Keyboard navigation for a horizontal tablist (WAI-ARIA tabs pattern):
 * Left/Right move and wrap, Home/End jump to the ends. Returns the new index,
 * or null when the key isn't one the tablist handles.
 */
export function nextTabIndex(key: string, current: number, length: number): number | null {
	if (length === 0) return null;
	switch (key) {
		case 'ArrowRight':
			return (current + 1) % length;
		case 'ArrowLeft':
			return (current - 1 + length) % length;
		case 'Home':
			return 0;
		case 'End':
			return length - 1;
		default:
			return null;
	}
}
