import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthEmailService } from './auth-email';
import { getLocale, overwriteGetLocale } from '$lib/paraglide/runtime';
import en from '../../../messages/organization-invitations/en.json';
import cs from '../../../messages/organization-invitations/cs.json';
import sk from '../../../messages/organization-invitations/sk.json';
import pl from '../../../messages/organization-invitations/pl.json';
import hu from '../../../messages/organization-invitations/hu.json';
import uk from '../../../messages/organization-invitations/uk.json';

const originalGetLocale = getLocale;
afterEach(() => overwriteGetLocale(originalGetLocale));

const doubles = vi.hoisted(() => {
	const order: string[] = [];
	const limit = vi.fn(async () => [{ rootUserId: 'fixture-user' }]);
	const where = vi.fn(() => ({ limit }));
	const from = vi.fn(() => ({ where }));
	const select = vi.fn(() => ({ from }));
	const onConflictDoNothing = vi.fn(async () => {
		order.push('bootstrap');
	});
	const values = vi.fn(() => ({ onConflictDoNothing }));
	const insert = vi.fn(() => ({ values }));
	const updateWhere = vi.fn(async () => undefined);
	const set = vi.fn(() => ({ where: updateWhere }));
	const update = vi.fn(() => ({ set }));
	const database = { insert, select, update };
	const after = vi.fn(async () => {
		order.push('audit');
	});
	const organizationHooks = { marker: true };
	const access = vi.fn();
	return {
		order,
		database,
		insert,
		set,
		after,
		organizationHooks,
		access,
		createDb: vi.fn(() => database),
		createEmail: vi.fn<() => AuthEmailService | undefined>(() => undefined),
		auditFactory: vi.fn(() => ({ after, organizationHooks })),
		betterAuth: vi.fn((options) => options),
		organization: vi.fn((options) => options)
	};
});
vi.mock('$app/server', () => ({ getRequestEvent: vi.fn() }));
vi.mock('$lib/server/db/control/client', () => ({ createControlDb: doubles.createDb }));
vi.mock('better-auth/adapters/drizzle', () => ({ drizzleAdapter: vi.fn(() => 'adapter-double') }));
vi.mock('better-auth/minimal', () => ({ betterAuth: doubles.betterAuth }));
vi.mock('better-auth/api', () => ({ createAuthMiddleware: (callback: unknown) => callback }));
vi.mock('better-auth/plugins', () => ({
	organization: doubles.organization,
	admin: vi.fn(),
	bearer: vi.fn(),
	anonymous: vi.fn()
}));
vi.mock('better-auth/svelte-kit', () => ({ sveltekitCookies: vi.fn() }));
vi.mock('$lib/server/development-auth', () => ({ developmentAuth: vi.fn() }));
vi.mock('$lib/server/admin-mcp-oauth', () => ({ adminMcpOAuth: vi.fn() }));
vi.mock('$lib/server/auth-email', () => ({ createAuthEmailService: doubles.createEmail }));
vi.mock('$lib/server/auth-organization-invitation-access', () => ({
	organizationInvitationAccess: doubles.access
}));
vi.mock('$lib/server/auth-organization-invitation-audit', () => ({
	createControlOrganizationInvitationAudit: doubles.auditFactory
}));
import { createAuth } from './auth';

describe('invitation auth factory composition without database or network', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		doubles.order.length = 0;
		doubles.createEmail.mockReturnValue(undefined);
	});
	it('registers both hooks and preserves sign-in/up bootstrap after awaited audit', async () => {
		createAuth('database-double', {
			BETTER_AUTH_SECRET: 'fixture-only',
			BETTER_AUTH_URL: 'http://localhost:5173'
		});
		const options = doubles.betterAuth.mock.calls[0][0];
		expect(doubles.auditFactory).toHaveBeenCalledWith(doubles.database);
		expect(options.hooks.before).toBe(doubles.access);
		expect(doubles.organization.mock.calls[0][0].organizationHooks).toBe(doubles.organizationHooks);
		for (const path of ['/sign-in/email', '/sign-up/email']) {
			doubles.order.length = 0;
			await options.hooks.after({
				path,
				context: { newSession: { user: { id: 'fixture-user' } } }
			});
			expect(doubles.order).toEqual(['audit', 'bootstrap']);
			expect(doubles.set).toHaveBeenLastCalledWith({ emailVerified: true, role: 'platformAdmin' });
		}
		doubles.insert.mockClear();
		await options.hooks.after({ path: '/organization/invite-member', context: {} });
		await options.hooks.after({ path: '/sign-in/email', context: {} });
		expect(doubles.insert).not.toHaveBeenCalled();
		doubles.after.mockRejectedValueOnce(new Error('fixture audit failure'));
		await expect(
			options.hooks.after({
				path: '/sign-in/email',
				context: { newSession: { user: { id: 'fixture-user' } } }
			})
		).rejects.toThrow('fixture audit failure');
		expect(doubles.insert).not.toHaveBeenCalled();
		expect(options.emailAndPassword).toEqual({
			enabled: true,
			requireEmailVerification: false,
			revokeSessionsOnPasswordReset: true
		});
		expect(options.emailVerification).toBeUndefined();
	});

	it.each(['absent', 'console-only'] as const)(
		'does not register a sender for %s delivery',
		(mode) => {
			if (mode === 'console-only')
				doubles.createEmail.mockReturnValue({
					sendPasswordReset: vi.fn(),
					sendVerification: vi.fn()
				});
			createAuth('database-double', {
				BETTER_AUTH_SECRET: 'fixture-only',
				BETTER_AUTH_URL: 'https://trusted.example/base'
			});
			expect(doubles.organization.mock.calls[0][0]).not.toHaveProperty('sendInvitationEmail');
			expect(doubles.organization.mock.calls[0][0].organizationHooks).toBe(
				doubles.organizationHooks
			);
		}
	);

	const catalogs = { en, cs, sk, pl, hu, uk };
	for (const [locale, catalog] of Object.entries(catalogs)) {
		for (const role of [
			'participant',
			'viewer',
			'moderator',
			'admin',
			'owner',
			'unknown'
		] as const) {
			it(`uses trusted origin, encoded capability and ${locale}/${role} copy with configured sender`, async () => {
				overwriteGetLocale(() => locale as keyof typeof catalogs);
				const send = vi.fn().mockResolvedValue(undefined);
				doubles.createEmail.mockReturnValue({
					sendPasswordReset: vi.fn(),
					sendVerification: vi.fn(),
					sendOrganizationInvitation: send
				});
				createAuth('database-double', {
					BETTER_AUTH_SECRET: 'fixture-only',
					BETTER_AUTH_URL: 'https://trusted.example/base'
				});
				const options = doubles.betterAuth.mock.calls[0][0];
				const plugin = doubles.organization.mock.calls[0][0];
				const invitation = {
					id: '//untrusted.example/id?x=#fragment',
					email: 'recipient@example.test',
					role,
					organization: { name: 'Authored organization' }
				};
				await plugin.sendInvitationEmail(invitation);
				const roleKey = `organization_invitations_role_${role}` as keyof typeof catalog;
				const interpolate = (value: string) =>
					value
						.replace('{organization}', invitation.organization.name)
						.replace('{role}', catalog[roleKey]);
				expect(send).toHaveBeenCalledExactlyOnceWith({
					to: invitation.email,
					url: 'https://trusted.example/account/invitations/%2F%2Funtrusted.example%2Fid%3Fx%3D%23fragment',
					copy: {
						subject: interpolate(catalog.organization_invitations_email_subject),
						intro: interpolate(catalog.organization_invitations_email_intro),
						action: catalog.organization_invitations_email_action,
						expires: catalog.organization_invitations_email_expires,
						ignore: catalog.organization_invitations_email_ignore
					}
				});
				expect(options.hooks.before).toBe(doubles.access);
				expect(plugin.organizationHooks).toBe(doubles.organizationHooks);
				expect(options.emailVerification.autoSignInAfterVerification).toBe(true);
				const failure = new Error('fixture delivery failure');
				send.mockRejectedValueOnce(failure);
				await expect(plugin.sendInvitationEmail(invitation)).rejects.toBe(failure);
			});
		}
	}
});
