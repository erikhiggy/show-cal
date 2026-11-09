import { describe, expect, it } from 'vitest';
import { errorMessage, unwrap } from './unwrap';

const res = (status: number) => new Response(null, { status });

describe('unwrap', () => {
	it('returns data on success', () => {
		expect(unwrap({ data: { ok: true }, response: res(200) })).toEqual({ ok: true });
	});

	it('throws on an empty-string error body (e.g. proxy 502 with the backend down)', () => {
		// openapi-fetch gives error === '' here, which is falsy: the bug this guards against.
		expect(() => unwrap({ error: '', response: res(502) })).toThrow('Request failed (502)');
	});

	it("uses the API's { error } message when present", () => {
		expect(() => unwrap({ error: { error: 'Show not found' }, response: res(404) })).toThrow('Show not found');
	});

	it('falls back for non-JSON text bodies and odd shapes', () => {
		expect(errorMessage('Bad Gateway', 502)).toBe('Request failed (502)');
		expect(errorMessage({ error: 42 }, 500)).toBe('Request failed (500)');
		expect(errorMessage(undefined, 500)).toBe('Request failed (500)');
	});
});
