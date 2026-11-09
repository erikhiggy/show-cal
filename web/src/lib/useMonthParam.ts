import { useSyncExternalStore } from 'react';

// The selected month lives in the URL (?month=YYYY-MM-DD), like the Svelte app,
// so it survives reloads and the back button works. No router needed.
const EVENT = 'monthchange';

function subscribe(cb: () => void) {
	window.addEventListener('popstate', cb);
	window.addEventListener(EVENT, cb);
	return () => {
		window.removeEventListener('popstate', cb);
		window.removeEventListener(EVENT, cb);
	};
}

const getSnapshot = () => new URLSearchParams(window.location.search).get('month') ?? '';

/** [month, setMonth]. `month` is undefined when the URL has none (= current month). */
export function useMonthParam(): [string | undefined, (iso: string) => void] {
	const month = useSyncExternalStore(subscribe, getSnapshot);
	const setMonth = (iso: string) => {
		const url = new URL(window.location.href);
		url.searchParams.set('month', iso);
		window.history.pushState(null, '', url);
		window.dispatchEvent(new Event(EVENT)); // pushState doesn't fire popstate
	};
	return [month || undefined, setMonth];
}
