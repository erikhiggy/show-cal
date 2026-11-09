/**
 * Runs `fn` over `items` with at most `limit` in flight. Results keep input
 * order, and each is `{ ok: true, value }` or `{ ok: false, error }`, so one
 * failure never aborts the rest.
 */
export type Settled<T> = { ok: true; value: T } | { ok: false; error: unknown };

export async function mapWithConcurrency<I, O>(
	items: readonly I[],
	limit: number,
	fn: (item: I, index: number) => Promise<O>
): Promise<Settled<O>[]> {
	const results = new Array<Settled<O>>(items.length);
	let next = 0;

	async function worker() {
		while (next < items.length) {
			const i = next++;
			try {
				results[i] = { ok: true, value: await fn(items[i]!, i) };
			} catch (error) {
				results[i] = { ok: false, error };
			}
		}
	}

	await Promise.all(Array.from({ length: Math.max(1, Math.min(limit, items.length)) }, worker));
	return results;
}
