import { locales } from '$lib/paraglide/runtime';

// eslint-disable-next-line no-control-regex -- intentionally reject ASCII controls in redirect targets
const unsafeRedirectCharacters = /[\\\u0000-\u001f\u007f]/;

export const safeLocalRedirect = (value: string | null | undefined, fallback = '/') => {
	if (!value || !value.startsWith('/') || value.startsWith('//')) return fallback;
	if (unsafeRedirectCharacters.test(value)) return fallback;
	return value;
};

export const withRedirectTo = (pathname: string, redirectTo: string) => {
	const parameters = new URLSearchParams({ redirectTo });
	return `${pathname}?${parameters.toString()}`;
};

export const safeOrganizationInvitationRedirect = (target: string | null | undefined): string => {
	const fallback = '/account';
	if (!target || safeLocalRedirect(target) !== target) return fallback;

	try {
		const origin = 'https://invitation-redirect.invalid';
		const parsed = new URL(target, origin);
		if (parsed.origin !== origin || target !== parsed.pathname) return fallback;
		if (/%(?![0-9a-f]{2})/i.test(target)) return fallback;

		const segments = parsed.pathname.slice(1).split('/');
		if (locales.some((locale) => locale === segments[0])) segments.shift();
		if (
			segments.length !== 3 ||
			segments[0] !== 'account' ||
			segments[1] !== 'invitations' ||
			!segments[2]
		) {
			return fallback;
		}

		return parsed.pathname;
	} catch {
		return fallback;
	}
};
