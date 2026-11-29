import { redirect } from '@sveltejs/kit';
import { cookieMaxAge, cookieName, isLocale } from '$lib/paraglide/runtime';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, cookies, url }) => {
	// Signed-in people go straight to their account; everyone else sees the landing page.
	if (locals.user && !locals.user.isAnonymous) redirect(303, '/account');
	// The language is the saved choice, else the browser's Accept-Language, else English
	// (Paraglide's cookie, preferredLanguage, baseLocale strategy). The header menu links here with
	// ?lang= so the server stores an explicit choice; a cookie written only by the browser is not
	// always accepted, and an explicit choice must outrank the browser's language.
	const requested = url.searchParams.get('lang');
	if (requested && isLocale(requested)) {
		cookies.set(cookieName, requested, { path: '/', maxAge: cookieMaxAge, httpOnly: false });
		redirect(303, '/');
	}

	return { heroPatternSeed: Math.random() };
};
