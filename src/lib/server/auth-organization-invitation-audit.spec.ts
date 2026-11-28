import { describe, expect, it } from 'vitest';
import { betterAuth } from 'better-auth/minimal';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { organization } from 'better-auth/plugins';
import { organizationAccessControl, organizationRoles } from './auth-permissions';
import {
	createOrganizationInvitationAudit,
	organizationInvitationFingerprint
} from './auth-organization-invitation-audit';
import type { controlAuditEvents } from './db/control/schema';

type AuditRow = typeof controlAuditEvents.$inferInsert;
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
	const events: AuditRow[] = [];
	let failAudit = false;
	let failDelivery = false;
	const audit = createOrganizationInvitationAudit(async (row) => {
		if (failAudit) throw new Error('audit unavailable');
		events.push(row);
	});
	const auth = betterAuth({
		baseURL: 'http://localhost:5173',
		secret: 'test-secret-at-least-thirty-two-characters',
		logger: { disabled: true },
		database: memoryAdapter(store),
		emailAndPassword: { enabled: true },
		hooks: { after: audit.after },
		plugins: [
			organization({
				ac: organizationAccessControl,
				roles: organizationRoles,
				organizationHooks: audit.organizationHooks,
				sendInvitationEmail: async () => {
					if (failDelivery) throw new Error('delivery unavailable');
				}
			})
		]
	});
	async function signup(email: string) {
		const response = await auth.api.signUpEmail({
			body: { email, name: 'Test user', password: 'test-password-123456' },
			asResponse: true
		});
		const { user } = (await response.json()) as { user: { id: string; email: string } };
		const cookie = response.headers
			.getSetCookie()
			.map((entry) => entry.split(';')[0])
			.join('; ');
		return { user, headers: new Headers({ cookie }) };
	}
	const owner = await signup('owner@example.test');
	const recipient = await signup('recipient@example.test');
	const outsider = await signup('outsider@example.test');
	const org = await auth.api.createOrganization({
		headers: owner.headers,
		body: { name: 'Audit test', slug: 'audit-test' }
	});
	if (!org) throw new Error('Missing fixture organization');
	const invite = (resend = false, email = recipient.user.email) =>
		auth.api.createInvitation({
			headers: owner.headers,
			body: { organizationId: org.id, email, role: 'participant', resend }
		});
	return {
		auth,
		store,
		events,
		owner,
		recipient,
		outsider,
		org,
		invite,
		failAudit: () => {
			failAudit = true;
		},
		failDelivery: () => {
			failDelivery = true;
		}
	};
}

describe('organization invitation control audit (Better Auth 1.6.27 lifecycle)', () => {
	it('records create/resend/accept exactly once using canonical actors, organization and fingerprint', async () => {
		const { auth, invite, events, owner, recipient, org, store } = await setup();
		const invitation = await invite();
		await invite(true);
		await invite(true);
		await auth.api.acceptInvitation({
			headers: recipient.headers,
			body: { invitationId: invitation.id }
		});
		expect(events.map((event) => event.action)).toEqual([
			'organization.invitation.created',
			'organization.invitation.resent',
			'organization.invitation.resent',
			'organization.invitation.accepted'
		]);
		expect(events.map((event) => event.actorUserId)).toEqual([
			owner.user.id,
			owner.user.id,
			owner.user.id,
			recipient.user.id
		]);
		for (const event of events) {
			expect(event).toMatchObject({
				organizationId: org.id,
				targetType: 'organizationInvitation',
				targetId: await organizationInvitationFingerprint(invitation.id)
			});
			expect(event.targetId).toMatch(/^[a-f0-9]{64}$/);
			expect(event.metadata).toEqual({
				role: 'participant',
				state: event.action.endsWith('accepted') ? 'accepted' : 'pending'
			});
			expect(JSON.stringify(event)).not.toContain(invitation.id);
			expect(JSON.stringify(event)).not.toContain(recipient.user.email);
		}
		expect(store.invitation).toHaveLength(1);
		expect(store.member).toHaveLength(2);
		await expect(
			auth.api.acceptInvitation({
				headers: recipient.headers,
				body: { invitationId: invitation.id }
			})
		).rejects.toBeDefined();
		expect(events).toHaveLength(4);
	});

	it('classifies resend:true with no existing invitation as one creation, including HTTP dispatch', async () => {
		const { auth, owner, org, events } = await setup();
		const response = await auth.handler(
			new Request('http://localhost:5173/api/auth/organization/invite-member', {
				method: 'POST',
				headers: {
					cookie: owner.headers.get('cookie')!,
					'content-type': 'application/json',
					origin: 'http://localhost:5173'
				},
				body: JSON.stringify({
					organizationId: org.id,
					email: 'http@example.test',
					role: 'viewer',
					resend: true
				})
			})
		);
		expect(response.status).toBe(200);
		expect(events.map((event) => event.action)).toEqual(['organization.invitation.created']);
		const resend = await auth.handler(
			new Request('http://localhost:5173/api/auth/organization/invite-member', {
				method: 'POST',
				headers: {
					cookie: owner.headers.get('cookie')!,
					'content-type': 'application/json',
					origin: 'http://localhost:5173'
				},
				body: JSON.stringify({
					organizationId: org.id,
					email: 'http@example.test',
					role: 'viewer',
					resend: true
				})
			})
		);
		expect(resend.status).toBe(200);
		expect(events.map((event) => event.action)).toEqual([
			'organization.invitation.created',
			'organization.invitation.resent'
		]);
	});

	it('records revoke and decline with current actor, not original inviter, and no repeated revoke event', async () => {
		const { auth, invite, events, owner, recipient } = await setup();
		const first = await invite();
		await auth.api.cancelInvitation({ headers: owner.headers, body: { invitationId: first.id } });
		await auth.api.cancelInvitation({ headers: owner.headers, body: { invitationId: first.id } });
		const second = await invite();
		await auth.api.rejectInvitation({
			headers: recipient.headers,
			body: { invitationId: second.id }
		});
		expect(events.map((event) => event.action)).toEqual([
			'organization.invitation.created',
			'organization.invitation.revoked',
			'organization.invitation.created',
			'organization.invitation.declined'
		]);
		expect(events[1]).toMatchObject({
			actorUserId: owner.user.id,
			metadata: { state: 'canceled', role: 'participant' }
		});
		expect(events[3]).toMatchObject({
			actorUserId: recipient.user.id,
			metadata: { state: 'rejected', role: 'participant' }
		});
		await expect(
			auth.api.rejectInvitation({ headers: recipient.headers, body: { invitationId: second.id } })
		).rejects.toBeDefined();
		expect(events).toHaveLength(4);
	});

	it('writes no success audit for denied create/resend/revoke, recipient mismatch or expired consent', async () => {
		const { auth, invite, events, outsider, recipient, org, store } = await setup();
		const invitation = await invite();
		for (const resend of [false, true]) {
			await expect(
				auth.api.createInvitation({
					headers: outsider.headers,
					body: {
						organizationId: org.id,
						email: recipient.user.email,
						role: 'participant',
						resend
					}
				})
			).rejects.toBeDefined();
		}
		await expect(invite()).rejects.toBeDefined();
		await expect(
			auth.api.cancelInvitation({
				headers: outsider.headers,
				body: { invitationId: invitation.id }
			})
		).rejects.toBeDefined();
		for (const operation of ['acceptInvitation', 'rejectInvitation'] as const) {
			await expect(
				auth.api[operation]({ headers: outsider.headers, body: { invitationId: invitation.id } })
			).rejects.toBeDefined();
		}
		store.invitation[0].expiresAt = new Date(0);
		await expect(
			auth.api.acceptInvitation({
				headers: recipient.headers,
				body: { invitationId: invitation.id }
			})
		).rejects.toBeDefined();
		// Installed reject does not check expiry; auditing must not call this successful consent.
		await auth.api.rejectInvitation({
			headers: recipient.headers,
			body: { invitationId: invitation.id }
		});
		expect(events.map((event) => event.action)).toEqual(['organization.invitation.created']);
		expect(store.member).toHaveLength(1);
	});

	it('creates a new capability for expired resend and does not audit expired revocation', async () => {
		const { auth, invite, events, owner, store } = await setup();
		const first = await invite();
		store.invitation[0].expiresAt = new Date(0);
		const second = await invite(true);
		expect(second.id).not.toBe(first.id);
		expect(events.map((event) => event.action)).toEqual([
			'organization.invitation.created',
			'organization.invitation.created'
		]);
		for (const invitation of store.invitation) invitation.expiresAt = new Date(0);
		await auth.api.cancelInvitation({
			headers: owner.headers,
			body: { invitationId: second.id }
		});
		expect(events).toHaveLength(2);
	});

	it.each(['create', 'resend'] as const)(
		'audits successful %s mutation even when the plugin swallows delivery failure',
		async (operation) => {
			const { invite, events, store, failDelivery } = await setup();
			if (operation === 'resend') await invite();
			failDelivery();
			await expect(invite(operation === 'resend')).resolves.toMatchObject({ status: 'pending' });
			expect(events.map((event) => event.action)).toEqual(
				operation === 'resend'
					? ['organization.invitation.created', 'organization.invitation.resent']
					: ['organization.invitation.created']
			);
			// runInBackgroundOrAwait catches delivery errors even without a background handler.
			// The audit describes a successful invitation mutation, not email delivery.
			expect(store.invitation).toHaveLength(1);
		}
	);

	it.each(['create', 'resend', 'accept', 'decline', 'revoke'] as const)(
		'propagates audit failure after %s without claiming rollback',
		async (operation) => {
			const { auth, invite, events, owner, recipient, store, failAudit } = await setup();
			const invitation = operation === 'create' ? undefined : await invite();
			failAudit();
			const mutation =
				operation === 'create'
					? invite()
					: operation === 'resend'
						? invite(true)
						: operation === 'accept'
							? auth.api.acceptInvitation({
									headers: recipient.headers,
									body: { invitationId: invitation!.id }
								})
							: operation === 'decline'
								? auth.api.rejectInvitation({
										headers: recipient.headers,
										body: { invitationId: invitation!.id }
									})
								: auth.api.cancelInvitation({
										headers: owner.headers,
										body: { invitationId: invitation!.id }
									});
			await expect(mutation).rejects.toThrow('audit unavailable');
			expect(events).toHaveLength(operation === 'create' ? 0 : 1);
			expect(store.invitation[0].status).toBe(
				operation === 'accept'
					? 'accepted'
					: operation === 'decline'
						? 'rejected'
						: operation === 'revoke'
							? 'canceled'
							: 'pending'
			);
			expect(store.member).toHaveLength(operation === 'accept' ? 2 : 1);
		}
	);
});
