import { describe, expect, it } from 'vitest';
import { redactOrganizationInvitationPath } from './organization-invitation';

const path = '/account/invitations/test-invitation-capability';
const safePath = '/account/invitations/[invitationId]';

describe('redactOrganizationInvitationPath', () => {
	it.each([
		[path, safePath],
		[`${path}?/accept`, `${safePath}?/accept`],
		[
			`https://juno.example${path}?view=1#details`,
			`https://juno.example${safePath}?view=1#details`
		],
		[`GET ${path}`, `GET ${safePath}`],
		['/account/invitations/test%2Dinvitation', safePath],
		[
			`/auth/sign-in?redirectTo=${path}&mode=email`,
			`/auth/sign-in?redirectTo=${safePath}&mode=email`
		]
	])('redacts only the invitation segment in %s', (input, expected) => {
		expect(redactOrganizationInvitationPath(input)).toBe(expected);
		expect(redactOrganizationInvitationPath(expected)).toBe(expected);
	});

	it.each([1, 2, 3])(
		'redacts redirectTo encoded %i times without changing other parameters',
		(depth) => {
			let target = `https://juno.example${path}?view=1#details`;
			let safe = `https://juno.example${safePath}?view=1#details`;
			for (let index = 0; index < depth; index += 1) {
				target = encodeURIComponent(target);
				safe = encodeURIComponent(safe);
			}
			expect(
				redactOrganizationInvitationPath(`/auth/sign-in?mode=email&redirectTo=${target}&keep=yes`)
			).toBe(`/auth/sign-in?mode=email&redirectTo=${safe}&keep=yes`);
		}
	);

	it.each(['redirectTo', 'callbackURL'])(
		'redacts invitation destinations in nested %s authentication callbacks',
		(parameter) => {
			const target = `/auth/sign-in?redirectTo=${encodeURIComponent(path)}`;
			// The outer callback is encoded once; redirectTo retains its separate encoding layer.
			const safe = `/auth/sign-in?redirectTo=${encodeURIComponent(safePath)}`;
			expect(
				redactOrganizationInvitationPath(
					`/api/auth/verify-email?token=synthetic&${parameter}=${encodeURIComponent(target)}`
				)
			).toBe(`/api/auth/verify-email?token=synthetic&${parameter}=${encodeURIComponent(safe)}`);
		}
	);

	it.each(['redirectTo', 'callbackURL'])(
		'preserves independent encoding layers for %s',
		(outer) => {
			const inner = outer === 'redirectTo' ? 'callbackURL' : 'redirectTo';
			const encode = (value: string, depth: number) => {
				for (let index = 0; index < depth; index += 1) value = encodeURIComponent(value);
				return value;
			};
			for (const fullUrl of [false, true]) {
				for (let outerDepth = 0; outerDepth <= 3; outerDepth += 1) {
					for (let innerDepth = 0; innerDepth <= 3; innerDepth += 1) {
						const base = fullUrl ? 'https://juno.example' : '';
						const target = `${base}/auth/sign-in?mode=email&${inner}=${encode(`${base}${path}?view=1#details`, innerDepth)}`;
						const safe = `${base}/auth/sign-in?mode=email&${inner}=${encode(`${base}${safePath}?view=1#details`, innerDepth)}`;
						const input = `/api/auth/verify-email?token=synthetic&${outer}=${encode(target, outerDepth)}&keep=yes`;
						const expected = `/api/auth/verify-email?token=synthetic&${outer}=${encode(safe, outerDepth)}&keep=yes`;
						const actual = redactOrganizationInvitationPath(input);
						expect(actual).toBe(expected);
						expect(actual).not.toContain('test-invitation-capability');
						expect(redactOrganizationInvitationPath(actual)).toBe(actual);
					}
				}
			}
		}
	);

	it('removes capabilities whose characters are themselves percent-encoded', () => {
		const encodedId = Array.from(
			'secret-capability',
			(character) => `%${character.charCodeAt(0).toString(16)}`
		).join('');
		const target = `/auth/sign-in?redirectTo=${encodeURIComponent(`/account/invitations/${encodedId}`)}`;
		const input = `/api/auth/verify-email?token=synthetic&callbackURL=${encodeURIComponent(target)}`;
		const safe = `/auth/sign-in?redirectTo=${encodeURIComponent(safePath)}`;
		const expected = `/api/auth/verify-email?token=synthetic&callbackURL=${encodeURIComponent(safe)}`;
		const actual = redactOrganizationInvitationPath(input);
		expect(actual).toBe(expected);
		expect(actual).not.toContain('secret-capability');
		expect(actual).not.toContain(encodedId);
		expect(actual).not.toContain(encodeURIComponent(encodeURIComponent(encodedId)));
		expect(redactOrganizationInvitationPath(actual)).toBe(actual);
	});

	it('keeps unrelated malformed query text without exposing an encoded invitation', () => {
		const target = `/auth/sign-in?note=%E0%A4%A&redirectTo=${encodeURIComponent(path)}&keep=a%26b`;
		const safe = `/auth/sign-in?note=%E0%A4%A&redirectTo=${encodeURIComponent(safePath)}&keep=a%26b`;
		const input = `/api/auth/verify-email?token=synthetic&callbackURL=${encodeURIComponent(target)}`;
		const expected = `/api/auth/verify-email?token=synthetic&callbackURL=${encodeURIComponent(safe)}`;
		expect(redactOrganizationInvitationPath(input)).toBe(expected);
		expect(redactOrganizationInvitationPath(expected)).toBe(expected);
	});

	it('fails closed for malformed encoded destinations that could conceal capabilities', () => {
		const input = `/auth/sign-in?redirectTo=${encodeURIComponent(path)}%E0%A4%A&keep=yes`;
		const expected = '/auth/sign-in?redirectTo=[invitationId]&keep=yes';
		expect(redactOrganizationInvitationPath(input)).toBe(expected);
		expect(redactOrganizationInvitationPath(expected)).toBe(expected);
	});

	it('bounds deeply nested destinations and excessive encoding without leaking', () => {
		let nested = path;
		for (let index = 0; index < 20_000; index += 1) nested = `/auth/sign-in?redirectTo=${nested}`;
		const result = redactOrganizationInvitationPath(nested);
		expect(result).not.toContain('test-invitation-capability');
		expect(redactOrganizationInvitationPath(result)).toBe(result);
		let encoded = path;
		for (let index = 0; index < 100; index += 1) encoded = encodeURIComponent(encoded);
		expect(redactOrganizationInvitationPath(`/auth/sign-in?callbackURL=${encoded}&keep=yes`)).toBe(
			'/auth/sign-in?callbackURL=[invitationId]&keep=yes'
		);
	});

	it.each([
		'test-invitation-capability',
		'Please accept your organization invitation',
		'/account/invitations',
		'/account/invitations/',
		'/account/invitations-other/test-invitation-capability',
		'/other/account/invitations/test-invitation-capability',
		'/api/organization/accept-invitation',
		'/auth/sign-in?redirectTo=%2Faccount%2Fsettings',
		'/auth/sign-in?redirectTo=ordinary%20invitation%20text',
		'/auth/sign-in?redirectTo=%E0%A4%A',
		'Encoded user text: %2Faccount%2Finvitations%2Fexample'
	])('preserves unrelated text and routes: %s', (input) => {
		expect(redactOrganizationInvitationPath(input)).toBe(input);
	});
});
