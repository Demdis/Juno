import { readFileSync } from 'node:fs';
import { eq, sql } from 'drizzle-orm';
import { describe, expect, it } from 'vitest';
import { createOrganizationEventRecord } from '../../organization-events';
import { createOrganizationDb } from './client';
import { organizationEvents } from './events.schema';
import { organizationState } from './tenancy.schema';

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

const insertSourceEvent = async (
	transaction: Parameters<Parameters<NonNullable<typeof database>['transaction']>[0]>[0],
	organizationId: string
) => {
	await transaction.insert(organizationState).values({ organizationId });
	const event = createOrganizationEventRecord({
		organizationId,
		actorType: 'user',
		actorId: 'admin-1',
		eventType: 'source.created',
		subjectType: 'source',
		subjectId: 'source-1',
		data: {
			source: { name: 'Daily News', slug: 'daily-news', status: 'active', tags: ['news'] }
		}
	});
	await transaction.insert(organizationEvents).values(event);
	return event;
};

describe.skipIf(!database)('organization event persistence', () => {
	it('accepts typed ambassador invitation events', async () => {
		if (!database) return;
		const organizationId = `org_ambassador_event_${crypto.randomUUID()}`;
		await expect(
			database.transaction(async (transaction) => {
				await transaction.insert(organizationState).values({ organizationId });
				await transaction.insert(organizationEvents).values(
					createOrganizationEventRecord({
						organizationId,
						conversationId: null,
						actorType: 'user',
						actorId: 'admin-1',
						eventType: 'ambassador.invitation.created',
						subjectType: 'ambassador-invitation',
						subjectId: 'invitation-1',
						data: {
							invitation: {
								createdByMemberId: 'member-admin',
								expiresAt: '2026-08-29T00:00:00.000Z'
							}
						}
					})
				);
				throw new Error('rollback ambassador event fixture');
			})
		).rejects.toThrow('rollback ambassador event fixture');
	});

	it('accepts typed source events and rejects unknown event types', async () => {
		if (!database) return;
		const organizationId = `org_source_event_type_${crypto.randomUUID()}`;
		await expect(
			database.transaction(async (transaction) => {
				await insertSourceEvent(transaction, organizationId);
				await transaction.execute(sql`
					insert into organization_event (
						id, organization_id, actor_type, actor_id, event_type, subject_type,
						subject_id, visibility, retention_class, data
					) values (
						${crypto.randomUUID()}, ${organizationId}, 'user', 'admin-1', 'source.unknown',
						'source', 'source-1', 'private', 'permanent', '{}'::jsonb
					)
				`);
			})
		).rejects.toThrow();
	});

	it.each(['update', 'delete'] as const)(
		'rejects %s to preserve append-only history',
		async (operation) => {
			if (!database) return;
			const organizationId = `org_source_event_append_${operation}_${crypto.randomUUID()}`;
			await expect(
				database.transaction(async (transaction) => {
					const event = await insertSourceEvent(transaction, organizationId);
					if (operation === 'update') {
						await transaction
							.update(organizationEvents)
							.set({ subjectId: 'changed' })
							.where(eq(organizationEvents.id, event.id));
					} else {
						await transaction.delete(organizationEvents).where(eq(organizationEvents.id, event.id));
					}
				})
			).rejects.toThrow();
		}
	);
});
