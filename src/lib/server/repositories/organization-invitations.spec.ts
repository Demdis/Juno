import { describe, expect, it, vi } from 'vitest';
import { betterAuth } from 'better-auth/minimal';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { organization } from 'better-auth/plugins';
import type { Auth } from '$lib/server/auth';
import { organizationAccessControl, organizationRoles } from '$lib/server/auth-permissions';
import { createOrganizationAuthorization } from '$lib/server/organization-authorization';
import {
	createOrganizationInvitations,
	createRecipientOrganizationInvitations,
	organizationInvitationPath
} from './organization-invitations';

async function setup() {
	const store: Record<string, Array<Record<string, unknown>>> = {
		user: [],
		session: [],
		account: [],
		verification: [],
		organization: [],
		member: [],
		invitation: []
	};
	const auth = betterAuth({
		baseURL: 'http://localhost:5173',
		secret: 'test-secret-at-least-thirty-two-characters',
		logger: { disabled: true },
		database: memoryAdapter(store),
		emailAndPassword: { enabled: true },
		plugins: [
			organization({
				ac: organizationAccessControl,
				roles: organizationRoles,
				membershipLimit: Number.MAX_SAFE_INTEGER
			})
		]
	});
	async function signup(email: string) {
		const response = await auth.api.signUpEmail({
			body: { email, name: email, password: 'test-password-123456' },
			asResponse: true
		});
		const body = (await response.json()) as { user: NonNullable<App.Locals['user']> };
		const cookie = response.headers
			.getSetCookie()
			.map((entry) => entry.split(';')[0])
			.join('; ');
		return { user: body.user as NonNullable<App.Locals['user']>, headers: new Headers({ cookie }) };
	}
	const owner = await signup('owner@example.test');
	const recipient = await signup('recipient@example.test');
	const outsider = await signup('outsider@example.test');
	const org = await auth.api.createOrganization({
		headers: owner.headers,
		body: { name: 'Test organization', slug: 'test-organization' }
	});
	if (!org) throw new Error('Test organization missing');
	const typedAuth = auth as unknown as Auth;
	const admin = (identity = owner, organizationId = org.id) => {
		const authorization = createOrganizationAuthorization(
			typedAuth,
			identity.user,
			identity.headers,
			'/o/test-organization/admin/members'
		);
		return createOrganizationInvitations(
			typedAuth,
			identity.headers,
			authorization,
			organizationId
		);
	};
	const receiver = (identity = recipient) =>
		createRecipientOrganizationInvitations({
			locals: { auth: typedAuth, user: identity.user } as App.Locals,
			request: new Request('http://localhost:5173/account/invitations/test', {
				headers: identity.headers
			}),
			url: new URL('http://localhost:5173/account/invitations/test')
		});
	return { store, auth, owner, recipient, outsider, org, admin, receiver };
}

describe('ordinary organization invitation consent (installed Better Auth plugin)', () => {
	it('encodes invitation IDs into safe local acceptance paths', () => {
		expect(organizationInvitationPath('//other.test/id?x=#fragment')).toBe(
			'/account/invitations/%2F%2Fother.test%2Fid%3Fx%3D%23fragment'
		);
	});

	it('creates only an invitation; acceptance creates participant membership and no conversation grant', async () => {
		const { admin, receiver, store, recipient, auth, org } = await setup();
		const invitation = await admin().create(recipient.user.email, 'participant');
		expect(store.member).toHaveLength(1);
		expect((await receiver().get(invitation.id)).organizationName).toBe('Test organization');
		await receiver().respond(invitation.id, 'accept');
		expect(store.member).toHaveLength(2);
		expect(store.member.find((entry) => entry.userId === recipient.user.id)?.role).toBe(
			'participant'
		);
		expect((await admin().list())[0].status).toBe('accepted');
		expect(store.conversation_access_grant).toBeUndefined();
		expect(
			await auth.api.hasPermission({
				headers: recipient.headers,
				body: { organizationId: org.id, permissions: { statement: ['moderate'] } }
			})
		).toMatchObject({ success: false });
		await expect(receiver().respond(invitation.id, 'accept')).rejects.toMatchObject({
			status: 410
		});
	});

	it.each(['create', 'cancel', 'resend', 'list'] as const)(
		'denies unauthorized %s before mutation',
		async (operation) => {
			const { admin, outsider, recipient, store } = await setup();
			const invitation = await admin().create(recipient.user.email, 'participant');
			const unauthorized = admin(outsider);
			await expect(
				operation === 'create'
					? unauthorized.create('other@example.test', 'admin')
					: operation === 'cancel'
						? unauthorized.cancel(invitation.id)
						: operation === 'resend'
							? unauthorized.resend(invitation.id)
							: unauthorized.list()
			).rejects.toMatchObject({ status: 403 });
			expect(store.member).toHaveLength(1);
			expect(store.invitation).toHaveLength(1);
			expect(store.invitation[0].status).toBe('pending');
		}
	);

	it('denies a different recipient, including rejection', async () => {
		const { admin, receiver, outsider, recipient, store } = await setup();
		const invitation = await admin().create(recipient.user.email, 'participant');
		await expect(receiver(outsider).get(invitation.id)).rejects.toMatchObject({ status: 410 });
		await expect(receiver(outsider).respond(invitation.id, 'accept')).rejects.toMatchObject({
			status: 410
		});
		await expect(receiver(outsider).respond(invitation.id, 'reject')).rejects.toMatchObject({
			status: 410
		});
		expect(store.member).toHaveLength(1);
	});

	it.each(['expired', 'revoked', 'declined'] as const)('never joins after %s', async (state) => {
		const { admin, receiver, recipient, store } = await setup();
		const invitation = await admin().create(recipient.user.email, 'participant');
		if (state === 'expired') store.invitation[0].expiresAt = new Date(0);
		if (state === 'revoked') await admin().cancel(invitation.id);
		if (state === 'declined') await receiver().respond(invitation.id, 'reject');
		await expect(receiver().respond(invitation.id, 'accept')).rejects.toMatchObject({
			status: 410
		});
		await expect(receiver().respond(invitation.id, 'reject')).rejects.toMatchObject({
			status: 410
		});
		expect(store.member).toHaveLength(1);
	});

	it('preserves plugin expiry and pending invitation identity on resend', async () => {
		const { admin, recipient, store } = await setup();
		const started = Date.now();
		const invitation = await admin().create(recipient.user.email, 'participant');
		expect(new Date(invitation.expiresAt).getTime() - started).toBeGreaterThanOrEqual(
			48 * 3600 * 1000 - 1000
		);
		expect(await admin().resend(invitation.id)).toEqual({
			outcome: 'renewed',
			invitationId: invitation.id,
			invitationPath: `/account/invitations/${encodeURIComponent(invitation.id)}`
		});
		expect(store.invitation).toHaveLength(1);
		expect(store.invitation[0].id).toBe(invitation.id);
		expect(store.member).toHaveLength(1);
	});

	it('replaces an expired pending invitation without reviving its old link (installed plugin)', async () => {
		const { admin, recipient, receiver, store } = await setup();
		const invitation = await admin().create(recipient.user.email, 'viewer');
		// Fixture only: production never writes expiry/status outside Better Auth.
		store.invitation[0].expiresAt = new Date(0);
		const started = Date.now();
		const result = await admin().resend(invitation.id);
		expect(result.outcome).toBe('replaced');
		expect(result.invitationId).not.toBe(invitation.id);
		expect(result.invitationPath).toBe(`/account/invitations/${result.invitationId}`);
		expect(store.invitation).toHaveLength(2);
		expect(store.invitation[0]).toMatchObject({
			id: invitation.id,
			status: 'pending',
			expiresAt: new Date(0)
		});
		const replacement = (await admin().list()).find((entry) => entry.id === result.invitationId)!;
		expect(replacement).toMatchObject({
			email: recipient.user.email,
			role: 'viewer',
			status: 'pending'
		});
		expect(new Date(replacement.expiresAt).getTime() - started).toBeGreaterThanOrEqual(
			48 * 3600 * 1000 - 1000
		);
		expect(new Date(replacement.expiresAt).getTime() - started).toBeLessThanOrEqual(
			48 * 3600 * 1000 + 1000
		);
		await expect(receiver().get(invitation.id)).rejects.toMatchObject({ status: 410 });
		await expect(receiver().respond(invitation.id, 'accept')).rejects.toMatchObject({
			status: 410
		});
		expect((await receiver().get(result.invitationId)).id).toBe(result.invitationId);
		expect(store.member).toHaveLength(1);
	});

	it('explicitly reports replacement when the plugin reuses another pending invitation for the email', async () => {
		const { admin, recipient, store } = await setup();
		const expired = await admin().create(recipient.user.email, 'participant');
		store.invitation[0].expiresAt = new Date(0);
		const existing = await admin().create(recipient.user.email, 'viewer');
		const result = await admin().resend(expired.id);
		expect(result).toEqual({
			outcome: 'replaced',
			invitationId: existing.id,
			invitationPath: `/account/invitations/${existing.id}`
		});
		expect(store.invitation).toHaveLength(2);
		expect(store.invitation.find((entry) => entry.id === existing.id)).toMatchObject({
			email: recipient.user.email,
			role: 'viewer',
			status: 'pending'
		});
		expect(store.invitation[0].expiresAt).toEqual(new Date(0));
		expect(store.member).toHaveLength(1);
	});

	it('requires sign-in for an independently accessed recipient operation', async () => {
		const { auth } = await setup();
		expect(() =>
			createRecipientOrganizationInvitations({
				locals: { auth, user: undefined } as unknown as App.Locals,
				request: new Request('http://localhost:5173/account/invitations/test'),
				url: new URL('http://localhost:5173/account/invitations/test')
			})
		).toThrow();
	});

	it('rejects an invitation exactly at the wrapper expiry boundary before mutation', async () => {
		const now = 1800000000000;
		const acceptInvitation = vi.fn();
		const rejectInvitation = vi.fn();
		const getInvitation = vi.fn().mockResolvedValue({
			email: 'recipient@example.test',
			status: 'pending',
			expiresAt: new Date(now)
		});
		const receiver = createRecipientOrganizationInvitations({
			locals: {
				user: { email: 'recipient@example.test', isAnonymous: false },
				auth: { api: { getInvitation, acceptInvitation, rejectInvitation } }
			} as unknown as App.Locals,
			request: new Request('http://localhost:5173/account/invitations/boundary'),
			url: new URL('http://localhost:5173/account/invitations/boundary')
		});
		const clock = vi.spyOn(Date, 'now').mockReturnValue(now);
		try {
			for (const response of ['accept', 'reject'] as const) {
				await expect(receiver.respond('boundary', response)).rejects.toMatchObject({ status: 410 });
			}
			expect(acceptInvitation).not.toHaveBeenCalled();
			expect(rejectInvitation).not.toHaveBeenCalled();
		} finally {
			clock.mockRestore();
		}
	});

	it('redirects anonymous recipients to sign-in with an encoded local return path', async () => {
		const { auth, recipient } = await setup();
		const pathname = organizationInvitationPath('opaque/id?');
		expect(() =>
			createRecipientOrganizationInvitations({
				locals: { auth, user: { ...recipient.user, isAnonymous: true } } as unknown as App.Locals,
				request: new Request(`http://localhost:5173${pathname}`),
				url: new URL(`http://localhost:5173${pathname}`)
			})
		).toThrow(
			expect.objectContaining({
				status: 303,
				location: `/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`
			})
		);
	});

	it('persists the explicitly accepted organization role and normalizes recipient email', async () => {
		const { admin, receiver, recipient, store } = await setup();
		const invitation = await admin().create(
			`  ${recipient.user.email.toUpperCase()}  `,
			'moderator'
		);
		expect(store.invitation[0].email).toBe(recipient.user.email);
		expect(store.member).toHaveLength(1);
		await receiver().respond(invitation.id, 'accept');
		expect(store.member.find((entry) => entry.userId === recipient.user.id)?.role).toBe(
			'moderator'
		);
	});

	it('forbids owner and arbitrary compound roles even when called without UI validation', async () => {
		const { admin, recipient, store } = await setup();
		await expect(admin().create(recipient.user.email, 'owner' as 'admin')).rejects.toMatchObject({
			status: 400
		});
		await expect(
			admin().create(recipient.user.email, 'participant,owner' as 'admin')
		).rejects.toMatchObject({ status: 400 });
		expect(store.invitation).toHaveLength(0);
	});

	it('checks tenant scope before canceling an invitation from another organization', async () => {
		const { admin, auth, owner, recipient, store } = await setup();
		const invitation = await admin().create(recipient.user.email, 'participant');
		const other = await auth.api.createOrganization({
			headers: owner.headers,
			body: { name: 'Other', slug: 'other' }
		});
		await expect(admin(owner, other!.id).cancel(invitation.id)).rejects.toMatchObject({
			status: 404
		});
		await expect(admin(owner, other!.id).resend(invitation.id)).rejects.toMatchObject({
			status: 404
		});
		expect(store.invitation[0].status).toBe('pending');
	});
});
