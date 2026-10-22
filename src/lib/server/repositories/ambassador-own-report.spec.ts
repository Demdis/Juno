import { readFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { describe, expect, it, vi } from 'vitest';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationReportAnalysisRequests,
	conversationReports,
	conversations,
	organizationEvents,
	organizationState
} from '$lib/server/db/organization/schema';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import {
	AmbassadorRepositoryError,
	createAmbassadorRepository,
	type AmbassadorDirectory
} from './ambassadors';

const connectionStringFromDevVars = () => {
	try {
		for (const line of readFileSync('.dev.vars', 'utf8').split('\n')) {
			const match = line.match(/^ORGANIZATION_DATABASE_URL\s*=\s*(.*)$/);
			if (match) return match[1].trim().replace(/^['"]|['"]$/g, '');
		}
	} catch {
		return undefined;
	}
	return undefined;
};

const connectionString = process.env.ORGANIZATION_DATABASE_URL ?? connectionStringFromDevVars();
const database = connectionString ? createOrganizationDb(connectionString) : undefined;
const rollback = new Error('rollback ambassador own report test');

const authorization = (userId: string) =>
	({
		user: { id: userId, isAnonymous: false },
		requireConversationPermission: vi.fn().mockResolvedValue(undefined)
	}) as unknown as OrganizationAuthorization;

describe.skipIf(!database)('ambassador own-source report', () => {
	it('creates one report per assignment with the assignment source and denies others', async () => {
		if (!database) return;
		await expect(
			database.transaction(async (transaction) => {
				const suffix = crypto.randomUUID();
				const organizationId = `org_ambassador_report_${suffix}`;
				const conversationId = `conversation_ambassador_report_${suffix}`;
				const conversation = {
					id: conversationId,
					title: 'Report',
					slug: `ambassador-report-${suffix}`
				};
				const organization = { id: organizationId, name: 'Demo', slug: 'demo' };
				await transaction.insert(organizationState).values({ organizationId });
				await transaction
					.insert(conversations)
					.values({ ...conversation, organizationId, status: 'open' });
				const members: Record<string, { id: string; role: string; name: string }> = {
					'admin-user': { id: 'member-admin', role: 'admin', name: 'Ada' },
					'ambassador-user': { id: 'member-ambassador', role: 'participant', name: 'Pat' }
				};
				const directory: AmbassadorDirectory = {
					findOrganizationBySlug: async (slug) =>
						slug === organization.slug ? organization : null,
					findConversation: async (id, slug) =>
						id === organizationId && slug === conversation.slug ? conversation : null,
					findMembership: async (_id, userId) =>
						members[userId] ? { id: members[userId].id, role: members[userId].role } : null,
					ensureParticipantMembership: async (_id, userId) => ({
						id: members[userId].id,
						role: members[userId].role
					}),
					findMemberProfile: async (_id, memberId) => {
						const match = Object.values(members).find((member) => member.id === memberId);
						return match ? { id: match.id, name: match.name } : null;
					}
				};
				const db = transaction as unknown as OrganizationDb;
				const admin = createAmbassadorRepository(db, authorization('admin-user'), directory);
				const ambassador = createAmbassadorRepository(
					db,
					authorization('ambassador-user'),
					directory
				);
				const invitation = await admin.createInvitation(organizationId, conversationId);
				const accepted = await ambassador.acceptInvitation({
					organizationSlug: 'demo',
					conversationSlug: conversation.slug,
					token: invitation.token
				});

				expect(await ambassador.getOwnReport(organizationId, conversationId)).toBeNull();
				const created = await ambassador.createOwnReport(organizationId, conversationId);
				expect(created).toMatchObject({
					visibility: 'public',
					configuration: { sourceIds: [accepted.sourceId] },
					isAmbassadorReport: true,
					renderMode: 'custom'
				});
				// Reopening the flow returns the same report instead of creating another.
				const again = await ambassador.createOwnReport(organizationId, conversationId);
				expect(again.id).toBe(created.id);
				expect((await ambassador.getOwnReport(organizationId, conversationId))?.id).toBe(
					created.id
				);
				const rows = await transaction
					.select({ id: conversationReports.id })
					.from(conversationReports)
					.where(eq(conversationReports.conversationId, conversationId));
				expect(rows).toHaveLength(1);

				// Without an assignment, an administrator cannot use the ambassador path.
				await expect(admin.createOwnReport(organizationId, conversationId)).rejects.toBeInstanceOf(
					AmbassadorRepositoryError
				);

				const [request] = await transaction
					.select({ status: conversationReportAnalysisRequests.status })
					.from(conversationReportAnalysisRequests)
					.where(eq(conversationReportAnalysisRequests.reportId, created.id));
				expect(request?.status).toBe('pending');
				const [event] = await transaction
					.select({ actorId: organizationEvents.actorId })
					.from(organizationEvents)
					.where(
						and(
							eq(organizationEvents.subjectId, created.id),
							eq(organizationEvents.eventType, 'conversation.report.created')
						)
					);
				expect(event?.actorId).toBe('ambassador-user');
				throw rollback;
			})
		).rejects.toBe(rollback);
	});
});
