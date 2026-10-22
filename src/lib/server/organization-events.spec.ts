import { describe, expect, it } from 'vitest';
import { getTableConfig, PgDialect } from 'drizzle-orm/pg-core';
import { organizationEvents, organizationEventTypes } from './db/organization/events.schema';
import { createOrganizationEventRecord, type OrganizationEventInput } from './organization-events';

describe('organization events', () => {
	it('keeps the SQL event-type constraint aligned with the typed event registry', () => {
		const constraint = getTableConfig(organizationEvents).checks.find(
			(check) => check.name === 'organization_event_event_type_check'
		)!;
		const sql = new PgDialect().sqlToQuery(constraint.value).sql;
		const allowed = [...sql.matchAll(/'([^']+)'/g)].map((match) => match[1]);
		expect(allowed).toEqual([...organizationEventTypes]);
		expect(allowed).toContain('conversation.report.presentation-updated');
	});

	it('types presentation history as private permanent, with only safe transition metadata', () => {
		type PresentationReport = Extract<
			OrganizationEventInput,
			{
				eventType: 'conversation.report.presentation-updated';
			}
		>['data']['report'];
		const report = {
			visibilityBefore: 'public',
			visibilityAfter: 'private',
			hadName: false,
			hasName: true,
			nameChanged: true,
			outputCardsChanged: true,
			outputCardCountBefore: 0,
			outputCardCountAfter: 2
		} satisfies PresentationReport;
		// Adding sensitive fields or omitting required metadata must fail the typed contract.
		// @ts-expect-error raw names are not audit metadata
		const unsafe: PresentationReport = { ...report, name: 'private title' };
		// @ts-expect-error transition flags and counts are required
		const incomplete: PresentationReport = {
			visibilityBefore: 'public',
			visibilityAfter: 'private'
		};
		void unsafe;
		void incomplete;
		const event = createOrganizationEventRecord({
			organizationId: 'organization-1',
			conversationId: 'conversation-1',
			actorType: 'user',
			actorId: 'admin-1',
			eventType: 'conversation.report.presentation-updated',
			subjectType: 'report',
			subjectId: 'report-1',
			data: { report }
		});
		expect(event.visibility).toBe('private');
		expect(event.retentionClass).toBe('permanent');
		expect(event.data).toEqual({ report });
	});

	it('keeps conversation access grants as private permanent accountability history', () => {
		const event = createOrganizationEventRecord({
			organizationId: 'organization-1',
			conversationId: 'conversation-1',
			actorType: 'user',
			actorId: 'admin-1',
			eventType: 'conversation.access.granted',
			subjectType: 'conversation',
			subjectId: 'conversation-1',
			data: { conversationAccess: { memberId: 'member-1', accessLevel: 'viewer' } }
		});

		expect(event.visibility).toBe('private');
		expect(event.retentionClass).toBe('permanent');
	});

	it('keeps member role changes as private permanent accountability history', () => {
		const event = createOrganizationEventRecord({
			organizationId: 'organization-1',
			actorType: 'user',
			actorId: 'owner-1',
			eventType: 'member.role.updated',
			subjectType: 'member',
			subjectId: 'member-1',
			data: { member: { roleBefore: 'participant', roleAfter: 'moderator' } }
		});

		expect(event.visibility).toBe('private');
		expect(event.retentionClass).toBe('permanent');
	});

	it.each([
		{
			eventType: 'conversation.report.created' as const,
			data: {
				report: {
					visibility: 'public' as const,
					hasInternalNote: false,
					configurationSchemaVersion: 1
				}
			}
		},
		{
			eventType: 'conversation.report.visibility-updated' as const,
			data: {
				report: { visibilityBefore: 'public' as const, visibilityAfter: 'private' as const }
			}
		},
		{
			eventType: 'conversation.report.note-updated' as const,
			data: { report: { hadInternalNote: false, hasInternalNote: true } }
		},
		{
			eventType: 'conversation.report.deleted' as const,
			data: { report: { visibility: 'private' as const, hadInternalNote: true } }
		}
	])('keeps $eventType as private permanent report history', ({ eventType, data }) => {
		const event = createOrganizationEventRecord({
			organizationId: 'organization-1',
			conversationId: 'conversation-1',
			actorType: 'user',
			actorId: 'admin-1',
			eventType,
			subjectType: 'report',
			subjectId: 'report-1',
			data
		} as OrganizationEventInput);

		expect(event.visibility).toBe('private');
		expect(event.retentionClass).toBe('permanent');
		expect(event.subjectType).toBe('report');
	});

	it.each([
		{
			eventType: 'source.created' as const,
			data: {
				source: { name: 'Daily News', slug: 'daily-news', status: 'active' as const, tags: [] }
			}
		},
		{
			eventType: 'source.updated' as const,
			data: {
				source: {
					before: {
						name: 'Daily News',
						slug: 'daily-news',
						status: 'active' as const,
						tags: []
					},
					after: {
						name: 'Daily Journal',
						slug: 'daily-news',
						status: 'active' as const,
						tags: ['news']
					}
				}
			}
		},
		{
			eventType: 'source.enabled' as const,
			data: { source: { statusBefore: 'disabled' as const, statusAfter: 'active' as const } }
		},
		{
			eventType: 'source.disabled' as const,
			data: { source: { statusBefore: 'active' as const, statusAfter: 'disabled' as const } }
		},
		{
			eventType: 'source.note.updated' as const,
			data: { sourceNote: { before: null, after: 'Priority publication' } }
		}
	])('keeps $eventType as private permanent history', ({ eventType, data }) => {
		const event = createOrganizationEventRecord({
			organizationId: 'organization-1',
			actorType: 'user',
			actorId: 'admin-1',
			eventType,
			subjectType: 'source',
			subjectId: 'source-1',
			data
		} as OrganizationEventInput);

		expect(event.visibility).toBe('private');
		expect(event.retentionClass).toBe('permanent');
		expect(event.subjectType).toBe('source');
	});

	it.each([
		{
			eventType: 'ambassador.invitation.created' as const,
			subjectType: 'ambassador-invitation' as const,
			data: {
				invitation: {
					createdByMemberId: 'member-admin',
					expiresAt: '2026-08-29T00:00:00.000Z'
				}
			}
		},
		{
			eventType: 'ambassador.invitation.revoked' as const,
			subjectType: 'ambassador-invitation' as const,
			data: {
				invitation: { createdByMemberId: 'member-admin', revokedByMemberId: 'member-admin' }
			}
		},
		{
			eventType: 'ambassador.invitation.accepted' as const,
			subjectType: 'ambassador-invitation' as const,
			data: { invitation: { invitationId: 'invitation-1', memberId: 'member-1' } }
		},
		{
			eventType: 'ambassador.assignment.activated' as const,
			subjectType: 'ambassador-assignment' as const,
			data: {
				assignment: {
					memberId: 'member-1',
					sourceId: 'source-1',
					invitationId: 'invitation-1'
				}
			}
		},
		{
			eventType: 'ambassador.assignment.revoked' as const,
			subjectType: 'ambassador-assignment' as const,
			data: {
				assignment: {
					memberId: 'member-1',
					sourceId: 'source-1',
					revokedByMemberId: 'member-admin'
				}
			}
		},
		{
			eventType: 'ambassador.source.associated' as const,
			subjectType: 'source' as const,
			data: {
				source: {
					sourceId: 'source-1',
					memberId: 'member-1',
					slug: 'ambassador-member-1',
					reused: false
				}
			}
		}
	])('keeps $eventType as private permanent history', ({ eventType, subjectType, data }) => {
		const event = createOrganizationEventRecord({
			organizationId: 'organization-1',
			conversationId: 'conversation-1',
			actorType: 'user',
			actorId: 'admin-1',
			eventType,
			subjectType,
			subjectId: 'subject-1',
			data
		} as OrganizationEventInput);

		expect(event.visibility).toBe('private');
		expect(event.retentionClass).toBe('permanent');
		expect(event.subjectType).toBe(subjectType);
	});

	it('classifies submitted statements as private permanent participant history', () => {
		const occurredAt = new Date('2026-08-16T10:00:00.000Z');
		const event = createOrganizationEventRecord({
			organizationId: 'organization-1',
			conversationId: 'conversation-1',
			actorType: 'participant',
			actorId: 'participant-1',
			eventType: 'statement.submitted',
			subjectType: 'statement',
			subjectId: 'statement-1',
			data: {
				statement: {
					body: 'A submitted statement.',
					originalLanguage: 'en',
					translationLanguages: ['cs', 'sk'],
					status: 'draft'
				}
			},
			occurredAt
		});

		expect(event).toMatchObject({
			actorType: 'participant',
			actorId: 'participant-1',
			visibility: 'private',
			retentionClass: 'permanent',
			occurredAt
		});
	});

	it('keeps manual translation edits as private permanent history', () => {
		const event = createOrganizationEventRecord({
			organizationId: 'organization-1',
			conversationId: 'conversation-1',
			actorType: 'user',
			actorId: 'moderator-1',
			eventType: 'statement.translation.saved',
			subjectType: 'statement',
			subjectId: 'statement-1',
			data: {
				statementTranslation: {
					language: 'cs',
					bodyBefore: null,
					bodyAfter: 'Překlad'
				}
			}
		});

		expect(event.visibility).toBe('private');
		expect(event.retentionClass).toBe('permanent');
	});

	it('records flow-card updates as private organization data', () => {
		const event = createOrganizationEventRecord({
			organizationId: 'organization-1',
			conversationId: 'conversation-1',
			actorType: 'user',
			actorId: 'admin-1',
			eventType: 'conversation.flow-card.updated',
			subjectType: 'flow-card',
			subjectId: 'card-1',
			data: {
				flowCard: {
					before: {
						kind: 'email',
						position: 1,
						config: { prompt: 'Email?' },
						status: 'active'
					},
					after: {
						kind: 'email',
						position: 1,
						config: { prompt: 'Your email address?' },
						status: 'active'
					}
				}
			}
		});

		expect(event.visibility).toBe('private');
		expect(event.retentionClass).toBe('standard');
	});

	it('records flow-card replacement history as private organization data', () => {
		const event = createOrganizationEventRecord({
			organizationId: 'organization-1',
			conversationId: 'conversation-1',
			actorType: 'user',
			actorId: 'admin-1',
			eventType: 'conversation.flow-card.replaced',
			subjectType: 'flow-card',
			subjectId: 'card-1',
			data: {
				flowCard: {
					replacementId: 'card-2',
					before: {
						kind: 'email',
						position: 1,
						config: { prompt: 'Email?' },
						status: 'active'
					},
					after: {
						kind: 'email',
						position: 2,
						config: { prompt: 'Your email address?' },
						status: 'active'
					}
				}
			}
		});

		expect(event.visibility).toBe('private');
		expect(event.retentionClass).toBe('standard');
	});

	it('classifies approved moderation as public permanent history', () => {
		const event = createOrganizationEventRecord({
			organizationId: 'organization-1',
			conversationId: 'conversation-1',
			actorType: 'user',
			actorId: 'user-1',
			eventType: 'statement.moderation.approved',
			subjectType: 'statement',
			subjectId: 'statement-1',
			data: {
				statement: {
					body: 'A submitted statement.',
					statusBefore: 'draft',
					statusAfter: 'published',
					rejectionCommentBefore: null,
					rejectionCommentAfter: null,
					rejectionTypeBefore: null,
					rejectionTypeAfter: null
				}
			}
		});

		expect(event.visibility).toBe('public');
		expect(event.retentionClass).toBe('permanent');
	});

	const lifecycleEvents = [
		{
			organizationId: 'organization-1',
			conversationId: 'conversation-1',
			actorType: 'user',
			actorId: 'admin-1',
			eventType: 'conversation.opened',
			subjectType: 'conversation',
			subjectId: 'conversation-1',
			data: { conversation: { statusBefore: 'closed', statusAfter: 'open' } }
		},
		{
			organizationId: 'organization-1',
			conversationId: 'conversation-1',
			actorType: 'user',
			actorId: 'admin-1',
			eventType: 'conversation.closed',
			subjectType: 'conversation',
			subjectId: 'conversation-1',
			data: { conversation: { statusBefore: 'draft', statusAfter: 'closed' } }
		},
		{
			organizationId: 'organization-1',
			conversationId: 'conversation-1',
			actorType: 'user',
			actorId: 'admin-1',
			eventType: 'conversation.returned-to-draft',
			subjectType: 'conversation',
			subjectId: 'conversation-1',
			data: { conversation: { statusBefore: 'open', statusAfter: 'draft' } }
		}
	] satisfies OrganizationEventInput[];

	it.each(lifecycleEvents)('keeps $eventType as public permanent history', (input) => {
		const event = createOrganizationEventRecord(input);

		expect(event.visibility).toBe('public');
		expect(event.retentionClass).toBe('permanent');
	});

	it('stores system events without a fabricated actor id', () => {
		const event = createOrganizationEventRecord({
			organizationId: 'organization-1',
			actorType: 'system',
			eventType: 'conversation.closed',
			subjectType: 'conversation',
			subjectId: 'conversation-1',
			data: { conversation: { statusBefore: 'open', statusAfter: 'closed' } }
		});

		expect(event.actorId).toBeNull();
	});
});
