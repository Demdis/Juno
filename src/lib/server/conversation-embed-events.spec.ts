import { describe, expect, it } from 'vitest';
import { createOrganizationEventRecord, type OrganizationEventInput } from './organization-events';

const placement = {
	name: 'Homepage poll',
	hostId: 'host-1',
	status: 'active' as const,
	originRules: { exactOrigins: ['https://www.example.test'] },
	sourceId: 'source-1',
	channel: 'homepage',
	securityGeneration: 3
};

const cases: OrganizationEventInput[] = [
	{
		organizationId: 'organization-1',
		actorType: 'user',
		actorId: 'admin-1',
		eventType: 'conversation.embed-policy.created',
		subjectType: 'conversation-embed-policy',
		subjectId: 'organization-1',
		data: { embedPolicy: { mode: 'allowlist', originRules: { exactOrigins: [] } } }
	},
	{
		organizationId: 'organization-1',
		actorType: 'user',
		actorId: 'admin-1',
		eventType: 'conversation.embed-policy.updated',
		subjectType: 'conversation-embed-policy',
		subjectId: 'organization-1',
		data: {
			embedPolicy: {
				before: { mode: 'disabled', originRules: {} },
				after: { mode: 'anywhere', originRules: {} }
			}
		}
	},
	{
		organizationId: 'organization-1',
		actorType: 'user',
		actorId: 'admin-1',
		eventType: 'conversation.embed-host.created',
		subjectType: 'conversation-embed-host',
		subjectId: 'host-1',
		data: {
			embedHost: {
				name: 'Main site',
				status: 'active',
				identityMode: 'host_provided',
				exactOrigins: ['https://www.example.test']
			}
		}
	},
	{
		organizationId: 'organization-1',
		actorType: 'user',
		actorId: 'admin-1',
		eventType: 'conversation.embed-host.updated',
		subjectType: 'conversation-embed-host',
		subjectId: 'host-1',
		data: {
			embedHost: {
				before: {
					name: 'Main site',
					status: 'active',
					identityMode: 'juno_anonymous',
					exactOrigins: ['https://www.example.test']
				},
				after: {
					name: 'Main website',
					status: 'active',
					identityMode: 'host_provided',
					exactOrigins: ['https://www.example.test']
				}
			}
		}
	},
	{
		organizationId: 'organization-1',
		conversationId: 'conversation-1',
		actorType: 'user',
		actorId: 'admin-1',
		eventType: 'conversation.embed-placement.created',
		subjectType: 'conversation-embed-placement',
		subjectId: 'placement-1',
		data: { embedPlacement: placement }
	},
	{
		organizationId: 'organization-1',
		conversationId: 'conversation-1',
		actorType: 'user',
		actorId: 'admin-1',
		eventType: 'conversation.embed-placement.updated',
		subjectType: 'conversation-embed-placement',
		subjectId: 'placement-1',
		data: {
			embedPlacement: {
				before: placement,
				after: { ...placement, name: 'Article poll' }
			}
		}
	},
	{
		organizationId: 'organization-1',
		conversationId: 'conversation-1',
		actorType: 'user',
		actorId: 'admin-1',
		eventType: 'conversation.embed-placement.status-updated',
		subjectType: 'conversation-embed-placement',
		subjectId: 'placement-1',
		data: { embedPlacement: { statusBefore: 'active', statusAfter: 'disabled' } }
	},
	{
		organizationId: 'organization-1',
		conversationId: 'conversation-1',
		actorType: 'user',
		actorId: 'admin-1',
		eventType: 'conversation.embed-placement.locator-rotated',
		subjectType: 'conversation-embed-placement',
		subjectId: 'placement-1',
		data: { embedPlacement: { securityGeneration: 3 } }
	},
	{
		organizationId: 'organization-1',
		conversationId: 'conversation-1',
		actorType: 'user',
		actorId: 'admin-1',
		eventType: 'conversation.embed-placement.security-generation-advanced',
		subjectType: 'conversation-embed-placement',
		subjectId: 'placement-1',
		data: { embedPlacement: { generationBefore: 3, generationAfter: 4 } }
	}
];

describe('conversation embed organization events', () => {
	it.each(cases)('keeps $eventType private and permanent without sensitive payloads', (input) => {
		const event = createOrganizationEventRecord(input);
		const serialized = JSON.stringify(event.data);

		expect(event.visibility).toBe('private');
		expect(event.retentionClass).toBe('permanent');
		expect(serialized).not.toMatch(/locator/i);
		expect(serialized).not.toMatch(/credential/i);
	});
});
