import { redirect, type Handle } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { createHmac } from 'crypto';

const PUBLIC_PATHS = ['/login'];

export function sessionToken(): string {
	return createHmac('sha256', env.AUTH_SECRET ?? env.AUTH_PASSWORD ?? 'dev')
		.update('show-cal-session')
		.digest('hex');
}

export const handle: Handle = async ({ event, resolve }) => {
	if (PUBLIC_PATHS.some((p) => event.url.pathname.startsWith(p))) {
		return resolve(event);
	}

	const token = event.cookies.get('session');
	if (token !== sessionToken()) {
		redirect(303, '/login');
	}

	return resolve(event);
};
