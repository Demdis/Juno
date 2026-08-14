import type { ControlDb } from '$lib/server/db/control/client';
import {
	controlAuditEvents,
	member,
	organization,
	platformBootstrap,
	session,
	user
} from '$lib/server/db/control/schema';
import { asc, count, desc, eq, gt } from 'drizzle-orm';

export const createPlatformAdminRepository = (database: ControlDb) => ({
	async getSummary() {
		const now = new Date();
		const [[users], [organizations], [activeSessions], [bannedUsers]] = await Promise.all([
			database.select({ count: count() }).from(user),
			database.select({ count: count() }).from(organization),
			database.select({ count: count() }).from(session).where(gt(session.expiresAt, now)),
			database.select({ count: count() }).from(user).where(eq(user.banned, true))
		]);

		return {
			users: users.count,
			organizations: organizations.count,
			activeSessions: activeSessions.count,
			bannedUsers: bannedUsers.count
		};
	},

	async listUsers() {
		const [users, memberships, [bootstrap]] = await Promise.all([
			database
				.select({
					id: user.id,
					name: user.name,
					email: user.email,
					emailVerified: user.emailVerified,
					role: user.role,
					isAnonymous: user.isAnonymous,
					banned: user.banned,
					banReason: user.banReason,
					createdAt: user.createdAt
				})
				.from(user)
				.orderBy(desc(user.createdAt)),
			database
				.select({
					id: member.id,
					userId: member.userId,
					role: member.role,
					organizationId: organization.id,
					organizationName: organization.name,
					organizationSlug: organization.slug
				})
				.from(member)
				.innerJoin(organization, eq(member.organizationId, organization.id)),
			database
				.select({ rootUserId: platformBootstrap.rootUserId })
				.from(platformBootstrap)
				.where(eq(platformBootstrap.id, 'root-administrator'))
				.limit(1)
		]);

		return users.map((currentUser) => ({
			...currentUser,
			isRootAdministrator: currentUser.id === bootstrap?.rootUserId,
			memberships: memberships.filter((membership) => membership.userId === currentUser.id)
		}));
	},

	async listOrganizations() {
		const [organizations, memberships] = await Promise.all([
			database
				.select({
					id: organization.id,
					name: organization.name,
					slug: organization.slug,
					logo: organization.logo,
					createdAt: organization.createdAt
				})
				.from(organization)
				.orderBy(asc(organization.name)),
			database
				.select({
					id: member.id,
					organizationId: member.organizationId,
					role: member.role,
					userId: user.id,
					userName: user.name,
					userEmail: user.email
				})
				.from(member)
				.innerJoin(user, eq(member.userId, user.id))
		]);

		return organizations.map((currentOrganization) => {
			const organizationMembers = memberships.filter(
				(membership) => membership.organizationId === currentOrganization.id
			);

			return {
				...currentOrganization,
				memberCount: organizationMembers.length,
				administrators: organizationMembers.filter((membership) =>
					['owner', 'admin'].includes(membership.role)
				)
			};
		});
	},

	async getRootAdministratorUserId() {
		const [bootstrap] = await database
			.select({ rootUserId: platformBootstrap.rootUserId })
			.from(platformBootstrap)
			.where(eq(platformBootstrap.id, 'root-administrator'))
			.limit(1);

		return bootstrap?.rootUserId;
	},

	async recordUserAction(
		actorUserId: string,
		action: 'platform.user.banned' | 'platform.user.unbanned' | 'platform.user.role_changed',
		targetUserId: string,
		metadata?: Record<string, unknown>
	) {
		await database.insert(controlAuditEvents).values({
			id: crypto.randomUUID(),
			actorUserId,
			action,
			targetType: 'user',
			targetId: targetUserId,
			metadata
		});
	}
});

export type PlatformAdminRepository = ReturnType<typeof createPlatformAdminRepository>;
