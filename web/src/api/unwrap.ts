/**
 * openapi-fetch reports failures as `{ error, response }`, but `error` is the
 * raw body: an empty string for an empty body (e.g. a proxy 502/504 when the
 * backend is down), which is falsy. So never test `if (error)`; check
 * `response.ok`, and use the API's `{ error: string }` message when present.
 */
interface Result<T> {
	data?: T;
	error?: unknown;
	response: Response;
}

export function errorMessage(error: unknown, status: number): string {
	if (typeof error === 'object' && error !== null && 'error' in error) {
		const msg = (error as { error: unknown }).error;
		if (typeof msg === 'string' && msg) return msg;
	}
	return `Request failed (${status})`;
}

/** Returns the response data, or throws an Error with a useful message. */
export function unwrap<T>({ data, error, response }: Result<T>): T {
	if (!response.ok) throw new Error(errorMessage(error, response.status));
	return data as T;
}
