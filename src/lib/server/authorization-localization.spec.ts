import { afterEach, describe, expect, it, vi } from 'vitest';
import { getLocale, overwriteGetLocale } from '$lib/paraglide/runtime';
import type { Auth } from './auth';
import type { OrganizationPermissionRequest } from './auth-permissions';
import { requirePermanentAccountUser } from './account-authorization';
import {
	createOrganizationAuthorization,
	requireOrganizationPermission,
	type ConversationAccessLevel
} from './organization-authorization';
import en from '../../../messages/organization-authorization/en.json';
import cs from '../../../messages/organization-authorization/cs.json';
import sk from '../../../messages/organization-authorization/sk.json';
import pl from '../../../messages/organization-authorization/pl.json';
import hu from '../../../messages/organization-authorization/hu.json';
import uk from '../../../messages/organization-authorization/uk.json';

const originalGetLocale = getLocale;
afterEach(() => overwriteGetLocale(originalGetLocale));
const catalogs = { en, cs, sk, pl, hu, uk };
const pathname = '/o/test/admin?return=/one two&language=uk';
const permission: OrganizationPermissionRequest = { organization: ['update'] };
const read: OrganizationPermissionRequest = { statement: ['read'] };
const user = { id: 'test-user', isAnonymous: false } as NonNullable<App.Locals['user']>;
const anonymous = { ...user, isAnonymous: true };
const setup = (
	current: App.Locals['user'],
	role: string | null = 'participant',
	level?: ConversationAccessLevel
) => {
	const hasPermission = vi.fn().mockResolvedValue({ success: false });
	const getOrganizationRole = vi.fn().mockResolvedValue(role);
	const listConversationGrants = vi
		.fn()
		.mockResolvedValue(level ? [{ conversationId: 'conversation', accessLevel: level }] : []);
	const auth = { api: { hasPermission } } as unknown as Auth;
	const headers = new Headers();
	const authorization = createOrganizationAuthorization(
		auth,
		current,
		headers,
		pathname,
		{ listConversationGrants },
		{ getOrganizationRole }
	);
	const guards = [
		() => requireOrganizationPermission(auth, current, headers, 'org', permission, pathname),
		() => authorization.user,
		() => authorization.require('org', permission),
		() => authorization.requireConversationPermission('org', 'conversation', read),
		() => authorization.listGrantedConversationIds('org'),
		() => requirePermanentAccountUser({ user: current } as App.Locals, pathname)
	];
	return { authorization, guards, hasPermission, getOrganizationRole, listConversationGrants };
};
const invoke = (guard: () => unknown) => Promise.resolve().then(guard);

for (const locale of Object.keys(catalogs) as Array<keyof typeof catalogs>) {
	describe(`authorization denial chrome: ${locale}`, () => {
		const catalog = catalogs[locale];
		it('uses fixed catalog messages without English fallback', () => {
			for (const key of Object.keys(en) as Array<keyof typeof en>) {
				if (key !== '$schema' && locale !== 'en') expect(catalog[key]).not.toBe(en[key]);
			}
			expect(en.organization_authorization_permanent_account_required).toBe(
				'A permanent account is required.'
			);
			expect(en.organization_authorization_operation_denied).toBe(
				'You do not have permission to perform this organization operation.'
			);
			expect(en.organization_authorization_conversation_denied).toBe(
				'You do not have permission to access this conversation.'
			);
		});
		for (let guardIndex = 0; guardIndex < 6; guardIndex++) {
			it(`localizes anonymous guard ${guardIndex} before dependencies`, async () => {
				overwriteGetLocale(() => locale);
				const context = setup(anonymous);
				await expect(invoke(context.guards[guardIndex])).rejects.toMatchObject({
					status: 403,
					body: { message: catalog.organization_authorization_permanent_account_required }
				});
				expect(context.hasPermission).not.toHaveBeenCalled();
				expect(context.getOrganizationRole).not.toHaveBeenCalled();
				expect(context.listConversationGrants).not.toHaveBeenCalled();
				await expect(context.authorization.has('org', permission)).resolves.toBe(false);
				await expect(
					context.authorization.hasConversationPermission('org', 'conversation', read)
				).resolves.toBe(false);
			});
			it(`preserves unauthenticated redirect for guard ${guardIndex}`, async () => {
				overwriteGetLocale(() => locale);
				const context = setup(undefined);
				await expect(invoke(context.guards[guardIndex])).rejects.toMatchObject({
					status: 303,
					location: `/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`
				});
				expect(context.hasPermission).not.toHaveBeenCalled();
				expect(context.getOrganizationRole).not.toHaveBeenCalled();
				expect(context.listConversationGrants).not.toHaveBeenCalled();
			});
		}
		it('localizes both organization denials and the conversation denial', async () => {
			overwriteGetLocale(() => locale);
			const context = setup(user);
			for (const index of [0, 2])
				await expect(invoke(context.guards[index])).rejects.toMatchObject({
					status: 403,
					body: { message: catalog.organization_authorization_operation_denied }
				});
			await expect(invoke(context.guards[3])).rejects.toMatchObject({
				status: 403,
				body: { message: catalog.organization_authorization_conversation_denied }
			});
			expect(context.hasPermission).toHaveBeenCalledTimes(1);
			expect(context.getOrganizationRole).toHaveBeenCalledTimes(2);
			expect(context.listConversationGrants).toHaveBeenCalledTimes(1);
		});
	});
}

describe('unchanged central authorization semantics', () => {
	it.each(['owner', 'admin'])('allows the existing global %s role', async (role) => {
		const context = setup(user, role);
		await expect(context.authorization.require('org', permission)).resolves.toBeUndefined();
		await expect(
			context.authorization.requireConversationPermission('org', 'conversation', read)
		).resolves.toBeUndefined();
		expect(context.listConversationGrants).not.toHaveBeenCalled();
		expect(context.hasPermission).not.toHaveBeenCalled();
		expect(context.authorization.user).toBe(user);
		expect(requirePermanentAccountUser({ user } as App.Locals, pathname)).toBe(user);
	});
	it.each(['viewer', 'moderator'] as const)(
		'keeps the %s grant conversation-scoped',
		async (level) => {
			const { authorization } = setup(user, 'participant', level);
			await expect(
				authorization.requireConversationPermission('org', 'conversation', read)
			).resolves.toBeUndefined();
			await expect(authorization.hasConversationPermission('org', 'other', read)).resolves.toBe(
				false
			);
			await expect(authorization.has('org', permission)).resolves.toBe(false);
			await expect(
				authorization.hasConversationPermission('org', 'conversation', { statement: ['moderate'] })
			).resolves.toBe(level === 'moderator');
			await expect(authorization.listGrantedConversationIds('org')).resolves.toEqual([
				'conversation'
			]);
		}
	);
	it.each([null, 'participant'])(
		'denies absent or existing unprivileged membership %s without throwing from predicates',
		async (role) => {
			const { authorization } = setup(user, role);
			await expect(authorization.has('org', permission)).resolves.toBe(false);
			await expect(
				authorization.hasConversationPermission('org', 'conversation', read)
			).resolves.toBe(false);
			await expect(authorization.listGrantedConversationIds('org')).resolves.toEqual([]);
		}
	);
	it('preserves the standalone allowed service result', async () => {
		const auth = {
			api: { hasPermission: vi.fn().mockResolvedValue({ success: true }) }
		} as unknown as Auth;
		await expect(
			requireOrganizationPermission(auth, user, new Headers(), 'org', permission, pathname)
		).resolves.toBe(user);
	});
});
