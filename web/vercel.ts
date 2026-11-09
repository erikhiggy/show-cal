import { routes, type VercelConfig } from '@vercel/config/v1';

// Vercel evaluates this file at build time. (Declared locally so the browser-only
// tsconfig doesn't need Node's types.)
declare const process: { env: Record<string, string | undefined> };

/**
 * The Go API's origin (the Cloud Run URL). Set `API_ORIGIN` in the Vercel project's
 * environment variables for Production, Preview and Development; it is deliberately not
 * committed. Fail the build rather than ship a rewrite that points nowhere.
 */
function apiOrigin(raw: string | undefined): string {
	if (!raw) {
		throw new Error('API_ORIGIN is not set: add it to the Vercel project environment variables (e.g. https://<service>.run.app).');
	}
	let url: URL;
	try {
		url = new URL(raw);
	} catch {
		throw new Error('API_ORIGIN is not a valid URL.');
	}
	if (url.protocol !== 'https:') {
		throw new Error(`API_ORIGIN must be an https:// URL, got ${url.protocol}//`);
	}
	return url.origin; // drops any trailing slash, path or query
}

const origin = apiOrigin(process.env.API_ORIGIN);

export const config: VercelConfig = {
	framework: 'vite',
	// Type-check gates the deploy, not just the bundle.
	buildCommand: 'npm run build',
	rewrites: [
		// Same-origin API: the browser only ever talks to this site, so there is no CORS.
		routes.rewrite('/api/:path*', `${origin}/api/:path*`),
		// Single-page app: deep links (e.g. /?month=2026-12-01 or any path) serve index.html.
		// Static assets are matched before rewrites, so this doesn't shadow /assets/*.
		routes.rewrite('/(.*)', '/index.html')
	],
	headers: [
		// Never cache API responses at the edge: they are live, per-user data. (New Vercel projects
		// respect upstream cache headers on external rewrites; this opts out explicitly.)
		routes.header('/api/:path*', [{ key: 'x-vercel-enable-rewrite-caching', value: '0' }])
	]
};
