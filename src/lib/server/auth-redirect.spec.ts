import { locales } from '$lib/paraglide/runtime';
import { safeOrganizationInvitationRedirect } from './auth-redirect';
import { describe, expect, it } from 'vitest';
import { safeLocalRedirect, withRedirectTo } from './auth-redirect';

describe('safeLocalRedirect', () => {
	it('keeps local conversation paths with query parameters', () => {
		expect(safeLocalRedirect('/o/demo/c/example?source=paper')).toBe(
			'/o/demo/c/example?source=paper'
		);
	});

	it.each(['https://example.test/o/demo', '//example.test/o/demo', '/\\example.test', '/o/demo\n'])(
		'rejects unsafe destination %s',
		(value) => expect(safeLocalRedirect(value, '/account')).toBe('/account')
	);

	it('builds an encoded redirect query', () => {
		expect(withRedirectTo('/auth/sign-in', '/o/demo/c/example?source=paper')).toBe(
			'/auth/sign-in?redirectTo=%2Fo%2Fdemo%2Fc%2Fexample%3Fsource%3Dpaper'
		);
	});
});

describe('safeOrganizationInvitationRedirect', () => {
	const invitation = '/account/invitations/opaque';
	const origin = 'https://redirect-test.invalid';

	it.each(['', ...locales.map((locale) => '/' + locale)])(
		'preserves a canonical invitation with locale prefix %s',
		(prefix) => {
			const target = prefix + invitation;
			expect(safeOrganizationInvitationRedirect(target)).toBe(target);
			expect(safeOrganizationInvitationRedirect(safeOrganizationInvitationRedirect(target))).toBe(
				target
			);
			expect(new URL(safeOrganizationInvitationRedirect(target), origin).origin).toBe(origin);
		}
	);

	it.each(['part%2Fpart%3F%23%25%5C', 'non-uuid', '%e2%82%ac', '%252F'])(
		'preserves an opaque encoded component %s',
		(id) => {
			const target = '/account/invitations/' + id;
			expect(safeOrganizationInvitationRedirect(target)).toBe(target);
		}
	);

	it.each([
		null,
		undefined,
		'',
		'/account',
		'/account/other',
		'/elsewhere',
		'https://redirect-test.invalid' + invitation,
		'//redirect-test.invalid' + invitation,
		'/\\redirect-test.invalid' + invitation,
		'\\account\\invitations\\opaque',
		invitation + '\n',
		invitation + '\t',
		invitation + '\u0000',
		'/auth/sign-in',
		'/auth/sign-up',
		'/auth/verify-email',
		'/%61uth/sign-in',
		...locales.map((locale) => '/' + locale + '/auth/sign-in'),
		...locales.map(
			(locale) => '/%' + locale.charCodeAt(0).toString(16) + locale.slice(1) + invitation
		),
		invitation + '?next=other',
		invitation + '?',
		invitation + '#fragment',
		invitation + '#',
		'/other/../account/invitations/opaque',
		'/account/./invitations/opaque',
		'/account/invitations/%2e',
		'/account/invitations/%2E%2e',
		'/account/invitations/',
		'/account/invitations',
		invitation + '/extra',
		'/' + locales[0] + '/' + locales[1] + invitation,
		'/unconfigured' + invitation,
		'/account/invitations/%',
		'/account/invitations/%2',
		'/account/invitations/%zz',
		'/account/invitations/\ud800'
	])('falls back without throwing for rejected target %s', (target) => {
		expect(safeOrganizationInvitationRedirect(target)).toBe('/account');
		expect(new URL(safeOrganizationInvitationRedirect(target), origin).origin).toBe(origin);
	});

	it('does not broaden or harden the existing general redirect contracts', () => {
		expect(safeLocalRedirect('/elsewhere?value=%2F')).toBe('/elsewhere?value=%2F');
		expect(withRedirectTo('/auth/sign-in', invitation)).toBe(
			'/auth/sign-in?' + new URLSearchParams({ redirectTo: invitation }).toString()
		);
	});
});
