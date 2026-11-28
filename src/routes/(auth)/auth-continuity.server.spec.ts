import { beforeEach, describe, expect, it, vi } from 'vitest';
import { locales } from '$lib/paraglide/runtime';

const services = vi.hoisted(() => ({
	rootAdministrator: vi.fn(),
	claimAdministrator: vi.fn(),
	database: vi.fn(),
	createOrganization: vi.fn(),
	administrationOptions: vi.fn(),
	platformAdministrator: vi.fn()
}));

// Entire owning service modules are replaced before any route is imported.
// This is orchestration coverage, not a cookie, provider, SDK, or database integration.
vi.mock('$lib/server/auth', () => ({
	getRootAdministratorUserId: services.rootAdministrator,
	claimRootAdministrator: services.claimAdministrator
}));
vi.mock('$lib/server/db/env', () => ({ controlDbFromEnv: services.database }));
vi.mock('$lib/server/account-authorization', () => ({
	canCreateOrganizationApplication: services.createOrganization
}));
vi.mock('$lib/server/organization-navigation', () => ({
	listOrganizationAdministrationOptions: services.administrationOptions
}));
vi.mock('$lib/server/platform-authorization', () => ({
	isPlatformAdministrator: services.platformAdministrator
}));

import { load as accountLoad } from '../(account)/+layout.server';
import { load as authLoad } from './+layout.server';
import { actions as signInActions, load as signInLoad } from './auth/sign-in/+page.server';
import { actions as signUpActions, load as signUpLoad } from './auth/sign-up/+page.server';
import { actions as verifyActions, load as verifyLoad } from './auth/verify-email/+page.server';

const origin = 'https://continuity-test.invalid';
const invitation = '/account/invitations/opaque';
const api = {
	signInEmail: vi.fn(),
	signUpEmail: vi.fn(),
	sendVerificationEmail: vi.fn()
};
const fields = () => ({
	name: 'Participant',
	email: ['participant', 'example.invalid'].join('@'),
	password: 'ordinary-test-password',
	passwordConfirmation: 'ordinary-test-password'
});
const makeEvent = (path: string, target: string, user: object | null = null) => {
	const form = new FormData();
	for (const [key, value] of Object.entries(fields())) form.set(key, value);
	return {
		locals: { user, auth: { api } },
		platform: { env: {} },
		route: { id: '/(account)/account/invitations/[invitationId]' },
		url: new URL(path + '?' + new URLSearchParams({ redirectTo: target }), origin),
		request: { formData: async () => form }
	};
};
type AccountEvent = Parameters<typeof accountLoad>[0];
type AuthEvent = Parameters<typeof authLoad>[0];
type SignInEvent = Parameters<typeof signInActions.default>[0];
type SignUpEvent = Parameters<typeof signUpActions.default>[0];
type VerifyEvent = Parameters<typeof verifyActions.default>[0];

beforeEach(() => {
	vi.clearAllMocks();
	services.database.mockReturnValue({});
	services.rootAdministrator.mockResolvedValue('existing-administrator');
	services.claimAdministrator.mockResolvedValue('existing-administrator');
	api.signInEmail.mockResolvedValue({});
	api.signUpEmail.mockResolvedValue({ user: { id: 'new-participant' }, token: 'mock-session' });
	api.sendVerificationEmail.mockResolvedValue({});
});

describe('invitation authentication control-flow units', () => {
	it.each(['', ...locales.map((locale) => '/' + locale)])(
		'keeps anonymous invitation entry and sign-in return %s',
		async (prefix) => {
			const target = prefix + invitation;
			const entry = makeEvent(target, target, { isAnonymous: true });
			let location: string | undefined;
			try {
				await accountLoad(entry as unknown as AccountEvent);
			} catch (result) {
				expect(result).toMatchObject({ status: 303 });
				location = (result as { location: string }).location;
			}
			expect(location).toBeDefined();
			const signInUrl = new URL(location!, origin);
			expect(signInUrl.pathname).toBe('/auth/sign-in');
			expect(signInUrl.searchParams.get('redirectTo')).toBe(target);
			const signIn = { ...entry, url: signInUrl };
			expect(await authLoad(signIn as unknown as AuthEvent)).toBeUndefined();
			expect(services.createOrganization).not.toHaveBeenCalled();
			expect(services.administrationOptions).not.toHaveBeenCalled();
			expect(services.platformAdministrator).not.toHaveBeenCalled();
			expect(await signInLoad(signIn as unknown as Parameters<typeof signInLoad>[0])).toMatchObject(
				{ redirectTo: target }
			);
			await expect(signInActions.default(signIn as unknown as SignInEvent)).rejects.toMatchObject({
				status: 303,
				location: target
			});
			expect(api.signInEmail).toHaveBeenCalledWith({
				body: { email: fields().email, password: fields().password }
			});
		}
	);

	it('keeps signed-out invitation entry explicit-login routing', async () => {
		await expect(
			accountLoad(makeEvent(invitation, invitation) as unknown as AccountEvent)
		).rejects.toMatchObject({
			status: 303,
			location: '/auth/sign-in?' + new URLSearchParams({ redirectTo: invitation })
		});
	});

	it('carries the signup callback and immediate-session return', async () => {
		const event = makeEvent('/auth/sign-up', invitation);
		expect(await signUpLoad(event as unknown as Parameters<typeof signUpLoad>[0])).toMatchObject({
			redirectTo: invitation,
			isInitialSetup: false
		});
		await expect(signUpActions.default(event as unknown as SignUpEvent)).rejects.toMatchObject({
			status: 303,
			location: invitation
		});
		expect(api.signUpEmail).toHaveBeenCalledWith({
			body: {
				name: fields().name,
				email: fields().email,
				password: fields().password,
				callbackURL: invitation
			}
		});
		expect(services.claimAdministrator).toHaveBeenCalled();
	});

	it('keeps verification-pending signup instead of forcing a session', async () => {
		api.signUpEmail.mockResolvedValue({ user: { id: 'new-participant' }, token: null });
		const event = makeEvent('/auth/sign-up', invitation);
		expect(await signUpActions.default(event as unknown as SignUpEvent)).toMatchObject({
			verificationSent: true
		});
		expect(api.signUpEmail).toHaveBeenCalledWith(
			expect.objectContaining({ body: expect.objectContaining({ callbackURL: invitation }) })
		);
		expect(api.signInEmail).not.toHaveBeenCalled();
	});

	it('preserves the first-administrator override', async () => {
		services.rootAdministrator.mockResolvedValue(null);
		services.claimAdministrator.mockResolvedValue('new-participant');
		const event = makeEvent('/auth/sign-up', invitation);
		expect(await signUpLoad(event as unknown as Parameters<typeof signUpLoad>[0])).toMatchObject({
			isInitialSetup: true
		});
		services.rootAdministrator.mockResolvedValue('new-participant');
		await expect(signUpActions.default(event as unknown as SignUpEvent)).rejects.toMatchObject({
			status: 303,
			location: '/admin'
		});
		expect(services.claimAdministrator).toHaveBeenCalled();
		expect(api.signInEmail).toHaveBeenCalled();
	});

	it.each(['exists', 'absent'])(
		'keeps verification resend existence neutral: %s',
		async (state) => {
			const event = makeEvent('/auth/verify-email', invitation);
			if (state === 'absent') api.sendVerificationEmail.mockRejectedValue(new Error());
			expect(await verifyLoad(event as unknown as Parameters<typeof verifyLoad>[0])).toMatchObject({
				redirectTo: invitation
			});
			expect(await verifyActions.default(event as unknown as VerifyEvent)).toMatchObject({
				requested: true
			});
			expect(api.sendVerificationEmail).toHaveBeenCalledWith({
				body: { email: fields().email, callbackURL: invitation }
			});
		}
	);
});
