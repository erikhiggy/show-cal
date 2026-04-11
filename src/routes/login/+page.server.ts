import { fail, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { sessionToken } from '../../hooks.server';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies }) => {
	if (cookies.get('session') === sessionToken()) {
		redirect(303, '/');
	}
};

export const actions: Actions = {
	default: async ({ request, cookies }) => {
		const data = await request.formData();
		const password = data.get('password');

		if (!env.AUTH_PASSWORD) {
			return fail(500, { error: 'AUTH_PASSWORD is not configured' });
		}

		if (password !== env.AUTH_PASSWORD) {
			return fail(401, { error: 'Incorrect password' });
		}

		cookies.set('session', sessionToken(), {
			path: '/',
			httpOnly: true,
			secure: true,
			sameSite: 'lax',
			maxAge: 60 * 60 * 24 * 30
		});

		redirect(303, '/');
	}
};
