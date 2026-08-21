import { describe, expect, it } from 'vitest';
import { shapeParticipantConversationHistory } from './participant-history';

const memberships = [
	{
		organizationId: 'org-one',
		organizationName: 'Organization One',
		organizationSlug: 'one'
	}
];

const activity = (organizationId: string, conversationId: string, participatedAt: string) => ({
	organizationId,
	conversationId,
	participantId: 'participant-one',
	participatedAt: new Date(participatedAt)
});

const conversation = (
	id: string,
	organizationId: string,
	status: 'draft' | 'open' | 'closed' | 'archived' = 'open'
) => ({
	id,
	organizationId,
	title: `Conversation ${id}`,
	slug: id,
	status
});

describe('participant conversation history shaping', () => {
	it('returns only participant-safe fields in deterministic latest-first order', () => {
		const result = shapeParticipantConversationHistory(
			memberships,
			[conversation('older', 'org-one', 'closed'), conversation('newer', 'org-one', 'open')],
			[
				activity('org-one', 'older', '2026-01-01T00:00:00Z'),
				activity('org-one', 'newer', '2026-02-01T00:00:00Z')
			],
			50
		);

		expect(result).toEqual([
			{
				organization: { name: 'Organization One', slug: 'one' },
				conversation: { title: 'Conversation newer', slug: 'newer', status: 'open' }
			},
			{
				organization: { name: 'Organization One', slug: 'one' },
				conversation: { title: 'Conversation older', slug: 'older', status: 'closed' }
			}
		]);
	});

	it('does not leak other tenants, inaccessible statuses, or conversations without activity', () => {
		const result = shapeParticipantConversationHistory(
			memberships,
			[
				conversation('visible', 'org-one'),
				conversation('no-activity', 'org-one'),
				conversation('draft', 'org-one', 'draft'),
				conversation('archived', 'org-one', 'archived'),
				conversation('other-tenant', 'org-two')
			],
			[
				activity('org-one', 'visible', '2026-01-01T00:00:00Z'),
				activity('org-one', 'draft', '2026-01-01T00:00:00Z'),
				activity('org-one', 'archived', '2026-01-01T00:00:00Z'),
				activity('org-two', 'other-tenant', '2026-01-01T00:00:00Z')
			],
			50
		);

		expect(result.map((item) => item.conversation.slug)).toEqual(['visible']);
	});

	it('deduplicates merged activity and applies the requested limit', () => {
		const result = shapeParticipantConversationHistory(
			memberships,
			[conversation('first', 'org-one'), conversation('second', 'org-one')],
			[
				activity('org-one', 'first', '2026-03-01T00:00:00Z'),
				{ ...activity('org-one', 'first', '2026-02-01T00:00:00Z'), participantId: 'merged' },
				activity('org-one', 'second', '2026-01-01T00:00:00Z')
			],
			1
		);

		expect(result.map((item) => item.conversation.slug)).toEqual(['first']);
	});
});
