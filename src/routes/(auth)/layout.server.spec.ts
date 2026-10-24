import { describe, expect, it } from 'vitest';
import { locales } from '$lib/paraglide/runtime';
import { load } from './+layout.server';

type Event = Parameters<typeof load>[0];
const invitation = '/account/invitations/opaque';
const event = (user: object | null, target?: string, routeId = '/(auth)/auth/sign-in') =>
	({
		locals: { user },
		route: { id: routeId },
		url: new URL(
			'/auth/sign-in' +
				(target === undefined ? '' : '?' + new URLSearchParams({ redirectTo: target })),
			'https://auth-test.invalid'
		)
	}) as Event;

describe('auth group invitation return', () => {
	it.each(['/(auth)/auth/mcp/login', '/(auth)/auth/mcp/consent'])(
		'lets the OAuth route handle an already signed-in user at %s',
		(routeId) => {
			expect(load(event({ isAnonymous: false }, undefined, routeId))).toBeUndefined();
		}
	);

	it('keeps an OAuth authorization return available to an already signed-in user', () => {
		expect(
			load(event({ isAnonymous: false }, '/auth/mcp/login?client_id=fixture'))
		).toBeUndefined();
	});

	it.each([null, { isAnonymous: true }])(
		'allows signed-out and anonymous entries without dependencies',
		(user) => {
			expect(load(event(user, invitation))).toBeUndefined();
		}
	);

	it.each(['', ...locales.map((locale) => '/' + locale)])(
		'redirects a permanent user to canonical invitation %s',
		(prefix) => {
			expect(() => load(event({ isAnonymous: false }, prefix + invitation))).toThrow(
				expect.objectContaining({ status: 303, location: prefix + invitation })
			);
		}
	);

	it('treats undefined isAnonymous as a permanent user', () => {
		expect(() => load(event({}, invitation))).toThrow(
			expect.objectContaining({ status: 303, location: invitation })
		);
	});

	it.each([
		undefined,
		'',
		'/account',
		'/elsewhere',
		'/auth/sign-in',
		'/auth/sign-up',
		'/auth/verify-email',
		'/' + locales[0] + '/auth/sign-in',
		'/%61uth/sign-in',
		'//auth-test.invalid',
		'https://auth-test.invalid' + invitation,
		invitation + '?query=1',
		invitation + '#fragment',
		'/account/./invitations/opaque',
		invitation + '/extra'
	])('retains the account fallback for non-invitation entry %s', (target) => {
		expect(() => load(event({ isAnonymous: false }, target))).toThrow(
			expect.objectContaining({ status: 303, location: '/account' })
		);
	});
});
