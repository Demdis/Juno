import { readFileSync } from 'node:fs';
import { and, count, eq } from 'drizzle-orm';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationParticipantAttributions,
	conversations,
	organizationSources,
	organizationState,
	participants
} from '$lib/server/db/organization/schema';
import {
	createParticipantConversationRepository,
	normalizeAttributionChannel
} from './participant-conversation';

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
const organizationA = `org_participant_attribution_a_${suffix}`;
const organizationB = `org_participant_attribution_b_${suffix}`;
const conversationA = `conversation_participant_attribution_a_${suffix}`;
const conversationA2 = `conversation_participant_attribution_a2_${suffix}`;
const sourceActive = `source_participant_attribution_active_${suffix}`;
const activeSlug = `active-${suffix}`;
const disabledSlug = `disabled-${suffix}`;
const crossOrganizationSlug = `cross-organization-${suffix}`;
const participantIds = Array.from(
	{ length: 9 },
	(_, index) => `participant_repository_attribution_${index}_${suffix}`
);

const clean = async () => {
	if (!database) return;
	await database
		.delete(conversationParticipantAttributions)
		.where(eq(conversationParticipantAttributions.organizationId, organizationA));
	await database.delete(conversations).where(eq(conversations.organizationId, organizationA));
	await database
		.delete(organizationSources)
		.where(eq(organizationSources.organizationId, organizationA));
	await database
		.delete(organizationSources)
		.where(eq(organizationSources.organizationId, organizationB));
	await database.delete(participants).where(eq(participants.organizationId, organizationA));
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
			slug: `first-touch-a-${suffix}`,
			title: 'First touch A',
			status: 'open'
		},
		{
			id: conversationA2,
			organizationId: organizationA,
			slug: `first-touch-a2-${suffix}`,
			title: 'First touch A2',
			status: 'open'
		}
	]);
	await database.insert(organizationSources).values([
		{
			id: sourceActive,
			organizationId: organizationA,
			name: 'Active source',
			slug: activeSlug
		},
		{
			id: `source_participant_attribution_disabled_${suffix}`,
			organizationId: organizationA,
			name: 'Disabled source',
			slug: disabledSlug,
			status: 'disabled'
		},
		{
			id: `source_participant_attribution_cross_${suffix}`,
			organizationId: organizationB,
			name: 'Cross-organization source',
			slug: crossOrganizationSlug
		}
	]);
	await database.insert(participants).values(
		participantIds.map((id) => ({
			id,
			organizationId: organizationA,
			status: 'anonymous' as const
		}))
	);
});

afterAll(clean);

describe('attribution channel normalization', () => {
	it('trims optional text and bounds it without rejecting participation', () => {
		expect(normalizeAttributionChannel('  email newsletter  ')).toBe('email newsletter');
		expect(normalizeAttributionChannel('   ')).toBeNull();
		expect(normalizeAttributionChannel(`  ${'x'.repeat(205)}  `)).toBe('x'.repeat(200));
	});
});

describe.skipIf(!database)('participant conversation first-touch attribution', () => {
	const repository = database ? createParticipantConversationRepository(database) : undefined;

	it('records whether the participant was created for the first conversation entry', async () => {
		if (!repository || !database) return;
		const participantId = participantIds[8];
		await database.delete(participants).where(eq(participants.id, participantId));
		const created = await repository.ensureParticipant(organizationA, { participantId });
		expect(created).toEqual({ id: participantId, created: true });
		const existing = await repository.ensureParticipant(organizationA, { participantId });
		expect(existing).toEqual({ id: participantId, created: false });
		await repository.ensureConversationAttribution(organizationA, conversationA, participantId, {
			sourceSlug: activeSlug,
			participantCreated: created.created
		});
		const [attribution] = await database
			.select({ participantCreated: conversationParticipantAttributions.participantCreated })
			.from(conversationParticipantAttributions)
			.where(
				and(
					eq(conversationParticipantAttributions.organizationId, organizationA),
					eq(conversationParticipantAttributions.conversationId, conversationA),
					eq(conversationParticipantAttributions.participantId, participantId)
				)
			);
		expect(attribution.participantCreated).toBe(true);
	});

	it('stores direct, source-only, channel-only, and combined entry independently', async () => {
		if (!repository) return;
		await expect(
			repository.ensureConversationAttribution(organizationA, conversationA, participantIds[0])
		).resolves.toMatchObject({ sourceId: null, channel: null });
		await expect(
			repository.ensureConversationAttribution(organizationA, conversationA, participantIds[1], {
				sourceSlug: activeSlug
			})
		).resolves.toMatchObject({ sourceId: sourceActive, channel: null });
		await expect(
			repository.ensureConversationAttribution(organizationA, conversationA, participantIds[2], {
				channel: '  Instagram  '
			})
		).resolves.toMatchObject({ sourceId: null, channel: 'Instagram' });
		await expect(
			repository.ensureConversationAttribution(organizationA, conversationA, participantIds[3], {
				sourceSlug: activeSlug,
				channel: 'email'
			})
		).resolves.toMatchObject({ sourceId: sourceActive, channel: 'email' });
	});

	it('ignores unknown, disabled, and cross-organization source slugs', async () => {
		if (!repository) return;
		for (const [index, sourceSlug] of ['missing', disabledSlug, crossOrganizationSlug].entries()) {
			await expect(
				repository.ensureConversationAttribution(
					organizationA,
					conversationA,
					participantIds[index + 4],
					{ sourceSlug, channel: `channel-${index}` }
				)
			).resolves.toMatchObject({ sourceId: null, channel: `channel-${index}` });
		}
	});

	it('retains the first entry while creating a separate association for a new conversation', async () => {
		if (!repository) return;
		const participantId = participantIds[0];
		await expect(
			repository.ensureConversationAttribution(organizationA, conversationA, participantId, {
				sourceSlug: activeSlug,
				channel: 'later'
			})
		).resolves.toMatchObject({ sourceId: null, channel: null });
		await expect(
			repository.ensureConversationAttribution(organizationA, conversationA2, participantId, {
				sourceSlug: activeSlug,
				channel: 'new-conversation'
			})
		).resolves.toMatchObject({ sourceId: sourceActive, channel: 'new-conversation' });
	});

	it('creates exactly one immutable winner during concurrent first entries', async () => {
		if (!repository || !database) return;
		const participantId = participantIds[7];
		const results = await Promise.all([
			repository.ensureConversationAttribution(organizationA, conversationA, participantId, {
				sourceSlug: activeSlug,
				channel: 'source-entry'
			}),
			repository.ensureConversationAttribution(organizationA, conversationA, participantId, {
				channel: 'direct-entry'
			})
		]);
		expect(results[0]).toEqual(results[1]);
		expect(results[0]).toSatisfy(
			(value: { sourceId: string | null; channel: string | null }) =>
				(value.sourceId === sourceActive && value.channel === 'source-entry') ||
				(value.sourceId === null && value.channel === 'direct-entry')
		);
		const [stored] = await database
			.select({ value: count() })
			.from(conversationParticipantAttributions)
			.where(
				and(
					eq(conversationParticipantAttributions.organizationId, organizationA),
					eq(conversationParticipantAttributions.conversationId, conversationA),
					eq(conversationParticipantAttributions.participantId, participantId)
				)
			);
		expect(stored.value).toBe(1);
	});
});
