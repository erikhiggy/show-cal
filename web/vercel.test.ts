import { afterEach, describe, expect, it, vi } from 'vitest';

// vercel.ts reads API_ORIGIN when it is imported, so reload it per case.
async function loadConfig(apiOrigin: string) {
	vi.resetModules();
	vi.stubEnv('API_ORIGIN', apiOrigin);
	return (await import('./vercel')).config;
}

afterEach(() => vi.unstubAllEnvs());

describe('vercel.ts', () => {
	it('proxies /api/* to the API origin, then falls back to the SPA', async () => {
		const config = await loadConfig('https://show-cal-api-123.us-east4.run.app');
		expect(config.rewrites).toEqual([
			{ source: '/api/:path*', destination: 'https://show-cal-api-123.us-east4.run.app/api/:path*' },
			{ source: '/(.*)', destination: '/index.html' }
		]);
	});

	it('keeps the API rule first: the catch-all would otherwise swallow /api', async () => {
		const config = await loadConfig('https://api.example.com');
		expect(config.rewrites?.[0]?.source).toBe('/api/:path*');
		expect(config.rewrites?.at(-1)?.source).toBe('/(.*)');
	});

	it('normalises a trailing slash, path or query on API_ORIGIN', async () => {
		for (const raw of ['https://api.example.com/', 'https://api.example.com/api', 'https://api.example.com/?x=1']) {
			const config = await loadConfig(raw);
			expect(config.rewrites?.[0]?.destination).toBe('https://api.example.com/api/:path*');
		}
	});

	it('opts API responses out of edge caching', async () => {
		const config = await loadConfig('https://api.example.com');
		expect(config.headers).toEqual([
			{ source: '/api/:path*', headers: [{ key: 'x-vercel-enable-rewrite-caching', value: '0' }] }
		]);
	});

	it('fails the build when API_ORIGIN is missing', async () => {
		await expect(loadConfig('')).rejects.toThrow(/API_ORIGIN is not set/);
	});

	it('rejects a non-https or malformed API_ORIGIN', async () => {
		await expect(loadConfig('http://api.example.com')).rejects.toThrow(/must be an https/);
		await expect(loadConfig('not a url')).rejects.toThrow(/not a valid URL/);
	});
});
