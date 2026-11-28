import type { OrganizationPlatformAssignableRole } from '$lib/server/auth-permissions';
import { timestampMsValue } from '$lib/server/db/columns';
import type { ControlDb } from '$lib/server/db/control/client';
import {
	controlAuditEvents,
	member,
	organization,
	organizationRegistrationRequests,
	platformBootstrap,
	session,
	user
} from '$lib/server/db/control/schema';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import { conversations, statements, votes } from '$lib/server/db/organization/schema';
import { appendOrganizationEvent } from '$lib/server/organization-events';
import { and, asc, count, desc, eq, gt, notInArray } from 'drizzle-orm';

export const createPlatformAdminRepository = (
	database: ControlDb,
	organizationDatabase?: OrganizationDb
) => {
	const listMemberships = () =>
		database
			.select({
				id: member.id,
				userId: member.userId,
				userName: user.name,
				userEmail: user.email,
				userImage: user.image,
				role: member.role,
				createdAt: member.createdAt,
				organizationId: organization.id,
				organizationName: organization.name,
				organizationSlug: organization.slug
			})
			.from(member)
			.innerJoin(organization, eq(member.organizationId, organization.id))
			.innerJoin(user, eq(member.userId, user.id));

	const repository = {
		async getSummary() {
			const now = new Date();
			const [[users], [organizations], [activeSessions], [bannedUsers]] = await Promise.all([
				database.select({ count: count() }).from(user).where(eq(user.isAnonymous, false)),
				database.select({ count: count() }).from(organization),
				database
					.select({ count: count() })
					.from(session)
					.where(gt(session.expiresAt, timestampMsValue(now))),
				database
					.select({ count: count() })
					.from(user)
					.where(and(eq(user.isAnonymous, false), eq(user.banned, true)))
			]);

			return {
				users: users.count,
				organizations: organizations.count,
				activeSessions: activeSessions.count,
				bannedUsers: bannedUsers.count
			};
		},

		async listUsers() {
			const [users, memberships, sessions, [bootstrap]] = await Promise.all([
				database
					.select({
						id: user.id,
						name: user.name,
						email: user.email,
						emailVerified: user.emailVerified,
						image: user.image,
						role: user.role,
						banned: user.banned,
						banReason: user.banReason,
						createdAt: user.createdAt
					})
					.from(user)
					.where(eq(user.isAnonymous, false))
					.orderBy(asc(user.name), asc(user.email)),
				listMemberships(),
				database
					.select({ userId: session.userId, createdAt: session.createdAt })
					.from(session)
					.orderBy(desc(session.createdAt)),
				database
					.select({ rootUserId: platformBootstrap.rootUserId })
					.from(platformBootstrap)
					.where(eq(platformBootstrap.id, 'root-administrator'))
					.limit(1)
			]);
			const lastSignIns = new Map<string, Date>();
			for (const currentSession of sessions) {
				if (!lastSignIns.has(currentSession.userId)) {
					lastSignIns.set(currentSession.userId, currentSession.createdAt);
				}
			}

			return users.map((currentUser) => ({
				...currentUser,
				isRootAdministrator: currentUser.id === bootstrap?.rootUserId,
				lastSignInAt: lastSignIns.get(currentUser.id) ?? null,
				memberships: memberships.filter((membership) => membership.userId === currentUser.id)
			}));
		},

		async getUser(userId: string) {
			return (
				(await repository.listUsers()).find((currentUser) => currentUser.id === userId) ?? null
			);
		},

		async listOrganizationApplications() {
			return database
				.select({
					id: organizationRegistrationRequests.id,
					name: organizationRegistrationRequests.proposedName,
					slug: organizationRegistrationRequests.proposedSlug,
					contactEmail: organizationRegistrationRequests.contactEmail,
					message: organizationRegistrationRequests.message,
					status: organizationRegistrationRequests.status,
					createdAt: organizationRegistrationRequests.createdAt,
					updatedAt: organizationRegistrationRequests.updatedAt,
					decisionNote: organizationRegistrationRequests.decisionNote,
					applicantUserId: user.id,
					applicantName: user.name,
					applicantEmail: user.email
				})
				.from(organizationRegistrationRequests)
				.innerJoin(user, eq(organizationRegistrationRequests.applicantUserId, user.id))
				.orderBy(desc(organizationRegistrationRequests.createdAt));
		},

		async getOrganizationApplication(requestId: string) {
			return (
				(await repository.listOrganizationApplications()).find(
					(application) => application.id === requestId
				) ?? null
			);
		},

		async findOrganizationOwnerByEmail(email: string) {
			const [owner] = await database
				.select({ id: user.id, name: user.name, email: user.email })
				.from(user)
				.where(
					and(
						eq(user.email, email.trim().toLowerCase()),
						eq(user.isAnonymous, false),
						eq(user.banned, false)
					)
				)
				.limit(1);

			return owner;
		},

		async listOrganizations() {
			const [organizations, memberships, conversationCounts, statementCounts, voteCounts] =
				await Promise.all([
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
					listMemberships(),
					organizationDatabase
						? organizationDatabase
								.select({ organizationId: conversations.organizationId, count: count() })
								.from(conversations)
								.groupBy(conversations.organizationId)
						: [],
					organizationDatabase
						? organizationDatabase
								.select({ organizationId: statements.organizationId, count: count() })
								.from(statements)
								.groupBy(statements.organizationId)
						: [],
					organizationDatabase
						? organizationDatabase
								.select({ organizationId: votes.organizationId, count: count() })
								.from(votes)
								.groupBy(votes.organizationId)
						: []
				]);

			return organizations.map((currentOrganization) => {
				const organizationMembers = memberships.filter(
					(membership) => membership.organizationId === currentOrganization.id
				);

				return {
					...currentOrganization,
					memberCount: organizationMembers.length,
					conversationCount:
						conversationCounts.find((row) => row.organizationId === currentOrganization.id)
							?.count ?? 0,
					statementCount:
						statementCounts.find((row) => row.organizationId === currentOrganization.id)?.count ??
						0,
					voteCount:
						voteCounts.find((row) => row.organizationId === currentOrganization.id)?.count ?? 0,
					members: organizationMembers,
					administrators: organizationMembers.filter((membership) =>
						['owner', 'admin'].includes(membership.role)
					)
				};
			});
		},

		async getOrganizationBySlug(slug: string) {
			return (
				(await repository.listOrganizations()).find(
					(currentOrganization) => currentOrganization.slug === slug
				) ?? null
			);
		},

		async listOrganizationMemberCandidates(organizationId: string) {
			const existing = await database
				.select({ userId: member.userId })
				.from(member)
				.where(eq(member.organizationId, organizationId));
			const existingIds = existing.map((row) => row.userId);
			return database
				.select({ id: user.id, name: user.name, email: user.email })
				.from(user)
				.where(
					and(
						eq(user.isAnonymous, false),
						eq(user.banned, false),
						existingIds.length ? notInArray(user.id, existingIds) : undefined
					)
				)
				.orderBy(asc(user.name), asc(user.email));
		},

		async updateOrganizationMemberRole(
			organizationId: string,
			memberId: string,
			role: OrganizationPlatformAssignableRole,
			actorUserId: string
		) {
			const [current] = await database
				.select({ id: member.id, role: member.role })
				.from(member)
				.where(and(eq(member.organizationId, organizationId), eq(member.id, memberId)))
				.limit(1);
			if (!current) return 'not-found' as const;
			if (current.role === 'owner') return 'owner' as const;
			await database
				.update(member)
				.set({ role })
				.where(and(eq(member.organizationId, organizationId), eq(member.id, memberId)));
			if (organizationDatabase) {
				await appendOrganizationEvent(organizationDatabase, {
					organizationId,
					actorType: 'user',
					actorId: actorUserId,
					eventType: 'member.role.updated',
					subjectType: 'member',
					subjectId: memberId,
					data: { member: { roleBefore: current.role, roleAfter: role } }
				});
			}
			return 'updated' as const;
		},

		async removeOrganizationMember(organizationId: string, memberId: string) {
			const [current] = await database
				.select({ id: member.id, role: member.role })
				.from(member)
				.where(and(eq(member.organizationId, organizationId), eq(member.id, memberId)))
				.limit(1);
			if (!current) return 'not-found' as const;
			if (current.role === 'owner') return 'owner' as const;
			await database
				.delete(member)
				.where(and(eq(member.organizationId, organizationId), eq(member.id, memberId)));
			return 'removed' as const;
		},

		async getUserPlatformRole(userId: string) {
			const [currentUser] = await database
				.select({ role: user.role })
				.from(user)
				.where(eq(user.id, userId))
				.limit(1);

			return currentUser?.role;
		},

		async getRootAdministratorUserId() {
			const [bootstrap] = await database
				.select({ rootUserId: platformBootstrap.rootUserId })
				.from(platformBootstrap)
				.where(eq(platformBootstrap.id, 'root-administrator'))
				.limit(1);

			return bootstrap?.rootUserId;
		},

		async recordAction(
			actorUserId: string,
			action: string,
			targetType: 'user' | 'organization' | 'member' | 'organizationApplication',
			targetId: string,
			metadata?: Record<string, unknown>
		) {
			await database.insert(controlAuditEvents).values({
				id: crypto.randomUUID(),
				actorUserId,
				action,
				targetType,
				targetId,
				metadata
			});
		},

		async recordUserAction(
			actorUserId: string,
			action:
				| 'platform.user.banned'
				| 'platform.user.unbanned'
				| 'platform.user.role_changed'
				| 'platform.user.organization_application_access_changed',
			targetUserId: string,
			metadata?: Record<string, unknown>
		) {
			await repository.recordAction(actorUserId, action, 'user', targetUserId, metadata);
		}
	};

	return repository;
};

export type PlatformAdminRepository = ReturnType<typeof createPlatformAdminRepository>;
