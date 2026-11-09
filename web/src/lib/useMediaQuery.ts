import { useSyncExternalStore } from 'react';

/** Tailwind's `md` breakpoint (48rem = 768px): wide enough for the sidebar layout. */
export const DESKTOP_QUERY = '(min-width: 768px)';

/** Live `window.matchMedia(query).matches`; correct on the first render. */
export function useMediaQuery(query: string): boolean {
	return useSyncExternalStore(
		(onChange) => {
			const mql = window.matchMedia(query);
			mql.addEventListener('change', onChange);
			return () => mql.removeEventListener('change', onChange);
		},
		() => window.matchMedia(query).matches
	);
}
