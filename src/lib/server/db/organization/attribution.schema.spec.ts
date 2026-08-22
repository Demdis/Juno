import { readFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { conversationParticipantAttributions } from './attribution.schema';
import { createOrganizationDb } from './client';
import { conversationCardSubmissions } from './conversation-flow.schema';
import { conversations, statements } from './conversations.schema';
import { participants } from './participants.schema';
import { organizationSources } from './sources.schema';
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
const suffix = crypto.randomUUID();
const organizationA = `org_attribution_a_${suffix}`;
const organizationB = `org_attribution_b_${suffix}`;
const conversationA = `conversation_attribution_a_${suffix}`;
const conversationB = `conversation_attribution_b_${suffix}`;
const sourceA = `source_attribution_a_${suffix}`;
const sourceB = `source_attribution_b_${suffix}`;
const participantIds = Array.from(
	{ length: 5 },
	(_, index) => `participant_attribution_${index}_${suffix}`
);

const clean = async () => {
	if (!database) return;
	await database
		.delete(conversationCardSubmissions)
		.where(eq(conversationCardSubmissions.organizationId, organizationA));
	await database.delete(statements).where(eq(statements.organizationId, organizationA));
	await database
		.delete(conversationParticipantAttributions)
		.where(eq(conversationParticipantAttributions.organizationId, organizationA));
	await database.delete(conversations).where(eq(conversations.organizationId, organizationA));
	await database.delete(conversations).where(eq(conversations.organizationId, organizationB));
	await database
		.delete(organizationSources)
		.where(eq(organizationSources.organizationId, organizationA));
	await database
		.delete(organizationSources)
		.where(eq(organizationSources.organizationId, organizationB));
	await database.delete(participants).where(eq(participants.organizationId, organizationA));
	await database.delete(participants).where(eq(participants.organizationId, organizationB));
	await database
		.delete(organizationState)
		.where(eq(organizationState.organizationId, organizationA));
	await database
		.delete(organizationState)
		.where(eq(organizationState.organizationId, organizationB));
};

beforeAll(async () => {
	if (!database) return;
	await clean();
	await database
		.insert(organizationState)
		.values([{ organizationId: organizationA }, { organizationId: organizationB }]);
	await database.insert(conversations).values([
		{
			id: conversationA,
			organizationId: organizationA,
			slug: `attribution-a-${suffix}`,
			title: 'Attribution A',
			status: 'open'
		},
		{
			id: conversationB,
			organizationId: organizationB,
			slug: `attribution-b-${suffix}`,
			title: 'Attribution B',
			status: 'open'
		}
	]);
	await database.insert(organizationSources).values([
		{
			id: sourceA,
			organizationId: organizationA,
			name: 'Source A',
			slug: `source-a-${suffix}`
		},
		{
			id: sourceB,
			organizationId: organizationB,
			name: 'Source B',
			slug: `source-b-${suffix}`
		}
	]);
	await database.insert(participants).values([
		...participantIds.map((id) => ({
			id,
			organizationId: organizationA,
			status: 'anonymous' as const
		})),
		{
			id: `participant_attribution_b_${suffix}`,
			organizationId: organizationB,
			status: 'anonymous'
		}
	]);
});

afterAll(clean);

describe.skipIf(!database)('conversation attribution schema', () => {
	it('stores direct, source-only, channel-only, and combined first touches independently', async () => {
		if (!database) return;
		await database.insert(conversationParticipantAttributions).values([
			{
				organizationId: organizationA,
				conversationId: conversationA,
				participantId: participantIds[0]
			},
			{
				organizationId: organizationA,
				conversationId: conversationA,
				participantId: participantIds[1],
				sourceId: sourceA
			},
			{
				organizationId: organizationA,
				conversationId: conversationA,
				participantId: participantIds[2],
				channel: 'Instagram'
			},
			{
				organizationId: organizationA,
				conversationId: conversationA,
				participantId: participantIds[3],
				sourceId: sourceA,
				channel: 'email-newsletter'
			}
		]);

		const rows = await database
			.select({
				participantId: conversationParticipantAttributions.participantId,
				sourceId: conversationParticipantAttributions.sourceId,
				channel: conversationParticipantAttributions.channel
			})
			.from(conversationParticipantAttributions)
			.where(eq(conversationParticipantAttributions.organizationId, organizationA));
		expect(rows).toHaveLength(4);
		expect(rows).toContainEqual({
			participantId: participantIds[0],
			sourceId: null,
			channel: null
		});
		expect(rows).toContainEqual({
			participantId: participantIds[3],
			sourceId: sourceA,
			channel: 'email-newsletter'
		});
		await expect(
			database
				.update(conversationParticipantAttributions)
				.set({ channel: 'rewritten' })
				.where(
					and(
						eq(conversationParticipantAttributions.organizationId, organizationA),
						eq(conversationParticipantAttributions.conversationId, conversationA),
						eq(conversationParticipantAttributions.participantId, participantIds[3])
					)
				)
		).rejects.toThrow();
	});

	it('enforces one tenant-safe first touch per participant and conversation', async () => {
		if (!database) return;
		await expect(
			database.insert(conversationParticipantAttributions).values({
				organizationId: organizationA,
				conversationId: conversationA,
				participantId: participantIds[0],
				sourceId: sourceA
			})
		).rejects.toThrow();
		await expect(
			database.insert(conversationParticipantAttributions).values({
				organizationId: organizationA,
				conversationId: conversationA,
				participantId: participantIds[4],
				sourceId: sourceB
			})
		).rejects.toThrow();
	});

	it('requires normalized bounded channel snapshots', async () => {
		if (!database) return;
		for (const channel of [' padded ', '', 'x'.repeat(201)]) {
			await expect(
				database.insert(conversationParticipantAttributions).values({
					organizationId: organizationA,
					conversationId: conversationA,
					participantId: participantIds[4],
					channel
				})
			).rejects.toThrow();
		}
	});

	it('stores immutable source and channel snapshots on submissions and participant statements', async () => {
		if (!database) return;
		await database.insert(conversationCardSubmissions).values({
			id: `submission_attribution_${suffix}`,
			organizationId: organizationA,
			conversationId: conversationA,
			participantId: participantIds[3],
			subjectType: 'flow-card',
			subjectId: `flow_card_${suffix}`,
			answerFingerprint: 'fingerprint',
			sourceId: sourceA,
			channel: 'QR code'
		});
		await database.insert(statements).values({
			id: `statement_attribution_${suffix}`,
			organizationId: organizationA,
			conversationId: conversationA,
			participantId: participantIds[3],
			sourceId: sourceA,
			channel: 'QR code',
			body: 'Participant statement'
		});

		const [submission] = await database
			.select({
				sourceId: conversationCardSubmissions.sourceId,
				channel: conversationCardSubmissions.channel
			})
			.from(conversationCardSubmissions)
			.where(eq(conversationCardSubmissions.id, `submission_attribution_${suffix}`));
		const [statement] = await database
			.select({ sourceId: statements.sourceId, channel: statements.channel })
			.from(statements)
			.where(eq(statements.id, `statement_attribution_${suffix}`));
		expect(submission).toEqual({ sourceId: sourceA, channel: 'QR code' });
		expect(statement).toEqual({ sourceId: sourceA, channel: 'QR code' });
		await expect(
			database
				.update(conversationCardSubmissions)
				.set({ channel: 'rewritten' })
				.where(eq(conversationCardSubmissions.id, `submission_attribution_${suffix}`))
		).rejects.toThrow();
		await expect(
			database
				.update(statements)
				.set({ sourceId: null })
				.where(eq(statements.id, `statement_attribution_${suffix}`))
		).rejects.toThrow();

		await expect(
			database.insert(statements).values({
				id: `statement_admin_provenance_${suffix}`,
				organizationId: organizationA,
				conversationId: conversationA,
				sourceId: sourceA,
				body: 'Administrator statement'
			})
		).rejects.toThrow();
		await expect(
			database.insert(conversationCardSubmissions).values({
				id: `submission_cross_tenant_${suffix}`,
				organizationId: organizationA,
				conversationId: conversationA,
				participantId: participantIds[4],
				subjectType: 'flow-card',
				subjectId: `flow_card_cross_tenant_${suffix}`,
				answerFingerprint: 'fingerprint',
				sourceId: sourceB
			})
		).rejects.toThrow();
	});
});
