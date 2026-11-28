import { beforeAll, describe, expect, it } from 'vitest';
import { betterAuth } from 'better-auth/minimal';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { anonymous, organization } from 'better-auth/plugins';
import { organizationAccessControl, organizationRoles } from './auth-permissions';
import { organizationInvitationAccess } from './auth-organization-invitation-access';

async function setup(guard = true) {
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
		hooks: guard ? { before: organizationInvitationAccess } : undefined,
		plugins: [
			anonymous(),
			organization({ ac: organizationAccessControl, roles: organizationRoles })
		]
	});
	async function signup(name: string) {
		const response = await auth.api.signUpEmail({
			body: { email: `${name}@example.test`, name, password: 'test-password-123456' },
			asResponse: true
		});
		const { user } = (await response.json()) as { user: { id: string } };
		const headers = new Headers({
			cookie: response.headers
				.getSetCookie()
				.map((s) => s.split(';')[0])
				.join('; ')
		});
		return { user, headers };
	}
	const owner = await signup('owner');
	const org = await auth.api.createOrganization({
		headers: owner.headers,
		body: { name: 'Private', slug: 'private' }
	});
	const foreign = await auth.api.createOrganization({
		headers: owner.headers,
		body: { name: 'Foreign', slug: 'foreign' }
	});
	if (!org || !foreign) throw new Error('Missing organizations');
	const invitation = await auth.api.createInvitation({
		headers: owner.headers,
		body: {
			organizationId: org.id,
			email: 'participant@example.test',
			role: 'participant'
		}
	});
	const actors = { owner } as Record<string, Awaited<ReturnType<typeof signup>>>;
	for (const [name, role] of Object.entries({
		admin: 'admin',
		viewer: 'viewer',
		moderator: 'moderator',
		participant: 'participant',
		conversationViewer: 'participant',
		conversationModerator: 'participant',
		outsider: null
	})) {
		const actor = (actors[name] = await signup(name));
		if (role)
			store.member.push({
				id: `member-${name}`,
				userId: actor.user.id,
				organizationId: org.id,
				role,
				createdAt: new Date()
			});
	}
	for (const actor of Object.values(actors)) {
		const session = store.session.find((s) => s.userId === actor.user.id)!;
		session.activeOrganizationId = org.id;
	}
	// Conversation-only grants are deliberately outside Better Auth's organization role authority.
	const conversationGrants = ['conversationViewer', 'conversationModerator'].map((name) => ({
		userId: actors[name].user.id,
		organizationId: org.id,
		conversationId: 'one-conversation',
		accessLevel: name
	}));
	const request = (actor: string | null, path: string) =>
		auth.handler(
			new Request(`http://localhost:5173/api/auth${path}`, {
				headers: actor ? actors[actor].headers : undefined
			})
		);
	return { auth, store, org, foreign, actors, invitation, request, conversationGrants };
}

describe('installed Better Auth invitation read HTTP boundary', () => {
	let fixture: Awaited<ReturnType<typeof setup>>;
	beforeAll(async () => {
		fixture = await setup();
	});
	for (const route of ['/organization/list-invitations', '/organization/get-full-organization']) {
		for (const actor of [
			'participant',
			'viewer',
			'moderator',
			'conversationViewer',
			'conversationModerator',
			'outsider'
		]) {
			it(`${route} forbids ${actor} without leaking invitation metadata`, async () => {
				const response = await fixture.request(actor, `${route}?organizationId=${fixture.org.id}`);
				expect(response.status).toBe(403);
				const body = await response.text();
				expect(body).not.toContain(fixture.invitation.id);
				expect(body).not.toContain('participant@example.test');
			});
		}
		for (const actor of ['owner', 'admin']) {
			it(`${route} permits ${actor} over HTTP and server API`, async () => {
				const response = await fixture.request(actor, `${route}?organizationId=${fixture.org.id}`);
				expect(response.status).toBe(200);
				expect(await response.text()).toContain(fixture.invitation.id);
				const call = route.endsWith('list-invitations')
					? fixture.auth.api.listInvitations
					: fixture.auth.api.getFullOrganization;
				expect(
					JSON.stringify(
						await call({
							headers: fixture.actors[actor].headers,
							query: { organizationId: fixture.org.id }
						})
					)
				).toContain(fixture.invitation.id);
			});
		}
		it(`${route} requires authentication and checks target membership, not active-org authority`, async () => {
			expect(
				(await fixture.request(null, `${route}?organizationId=${fixture.org.id}`)).status
			).toBe(401);
			expect(
				(await fixture.request('admin', `${route}?organizationId=${fixture.foreign.id}`)).status
			).toBe(403);
			expect((await fixture.request('admin', route)).status).toBe(200);
			await expect(
				(route.endsWith('list-invitations')
					? fixture.auth.api.listInvitations
					: fixture.auth.api.getFullOrganization)({
					headers: fixture.actors.participant.headers,
					query: { organizationId: fixture.org.id }
				})
			).rejects.toMatchObject({ status: 'FORBIDDEN' });
		});
	}
	it('forbids an authoritative anonymous identity on both directory reads', async () => {
		const user = fixture.store.user.find((u) => u.id === fixture.actors.owner.user.id)!;
		user.isAnonymous = true;
		try {
			for (const route of [
				'/organization/list-invitations',
				'/organization/get-full-organization'
			]) {
				expect(
					(await fixture.request('owner', `${route}?organizationId=${fixture.org.id}`)).status
				).toBe(403);
			}
		} finally {
			user.isAnonymous = false;
		}
	});
	it('protects full metadata slug resolution, including slug precedence over authorized ID', async () => {
		expect(
			(
				await fixture.request(
					'participant',
					'/organization/get-full-organization?organizationSlug=private&membersLimit=0'
				)
			).status
		).toBe(403);
		expect(
			(
				await fixture.request(
					'admin',
					`/organization/get-full-organization?organizationSlug=foreign&organizationId=${fixture.org.id}`
				)
			).status
		).toBe(403);
		expect(
			(
				await fixture.request(
					'admin',
					'/organization/get-full-organization?organizationSlug=private'
				)
			).status
		).toBe(200);
	});
	it('does not grant authority from stale active organization or forged identity headers', async () => {
		const actor = fixture.actors.outsider;
		expect((await fixture.request('outsider', '/organization/list-invitations')).status).toBe(403);
		const headers = new Headers(actor.headers);
		headers.set('x-user-id', fixture.actors.owner.user.id);
		headers.set('x-organization-role', 'owner');
		expect(
			(
				await fixture.auth.handler(
					new Request(
						`http://localhost:5173/api/auth/organization/list-invitations?organizationId=${fixture.org.id}`,
						{ headers }
					)
				)
			).status
		).toBe(403);
	});
	it('uses explicit target over active preference but rechecks fallback membership', async () => {
		const session = fixture.store.session.find((s) => s.userId === fixture.actors.admin.user.id)!;
		session.activeOrganizationId = fixture.foreign.id;
		try {
			for (const route of [
				'/organization/list-invitations',
				'/organization/get-full-organization'
			]) {
				expect((await fixture.request('admin', route)).status).toBe(403);
				expect(
					(await fixture.request('admin', `${route}?organizationId=${fixture.org.id}`)).status
				).toBe(200);
			}
		} finally {
			session.activeOrganizationId = fixture.org.id;
		}
	});
	it('rechecks current membership and session revocation', async () => {
		const member = fixture.store.member.find((m) => m.userId === fixture.actors.admin.user.id)!;
		member.role = 'participant';
		try {
			expect(
				(
					await fixture.request(
						'admin',
						`/organization/list-invitations?organizationId=${fixture.org.id}`
					)
				).status
			).toBe(403);
		} finally {
			member.role = 'admin';
		}
		const session = fixture.store.session.find(
			(s) => s.userId === fixture.actors.outsider.user.id
		)!;
		const expiresAt = session.expiresAt;
		session.expiresAt = new Date(0);
		try {
			expect(
				(
					await fixture.request(
						'outsider',
						`/organization/list-invitations?organizationId=${fixture.org.id}`
					)
				).status
			).toBe(401);
		} finally {
			session.expiresAt = expiresAt;
			if (!fixture.store.session.includes(session)) fixture.store.session.push(session);
		}
	});
	it('preserves own-session discovery and recipient invitation APIs', async () => {
		fixture.store.user.find((u) => u.id === fixture.actors.participant.user.id)!.emailVerified =
			true;
		for (const route of [
			'/get-session',
			'/organization/list',
			'/organization/get-active-member',
			'/organization/list-user-invitations',
			`/organization/get-invitation?id=${fixture.invitation.id}`
		]) {
			expect((await fixture.request('participant', route)).status, route).toBe(200);
		}
	});
	it('preserves null full-organization discovery without an active organization', async () => {
		const session = fixture.store.session.find(
			(s) => s.userId === fixture.actors.outsider.user.id
		)!;
		session.activeOrganizationId = null;
		const response = await fixture.request('outsider', '/organization/get-full-organization');
		expect(response.status).toBe(200);
		expect(await response.json()).toBeNull();
	});
	it('reproduces both installed-plugin exposures without the before hook', async () => {
		const unguarded = await setup(false);
		for (const route of ['/organization/list-invitations', '/organization/get-full-organization']) {
			const response = await unguarded.request(
				'participant',
				`${route}?organizationId=${unguarded.org.id}`
			);
			expect(response.status).toBe(200);
			expect(await response.text()).toContain(unguarded.invitation.id);
		}
	});
});
