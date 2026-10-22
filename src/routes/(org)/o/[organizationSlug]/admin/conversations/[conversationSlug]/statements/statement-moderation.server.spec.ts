import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { RequestEvent } from '@sveltejs/kit';
import { createOrganizationAuthorization } from '$lib/server/organization-authorization';
import type { Auth } from '$lib/server/auth';
import {
	moderateStatementForRequest,
	statementModerationInput
} from './statement-moderation.server';

vi.mock('$lib/server/conversation-live', () => ({
	conversationLiveTopics: (organizationId: string, conversationId: string) => ({
		eligibility: { organizationId, conversationId }
	})
}));

const mocks = vi.hoisted(() => ({ context: vi.fn() }));
vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsContext: mocks.context
}));

const input = () =>
	statementModerationInput.parse({
		organizationSlug: 'demo',
		conversationSlug: 'discussion',
		statementId: 'opinion',
		decision: 'published'
	});
const invalidate = vi.fn();
const log = vi.fn();
const event = {
	locals: { services: { liveUpdates: { invalidate } }, log: { set: log } }
} as unknown as RequestEvent;
const repository = {
	findOrganizationBySlug: vi.fn(),
	findConversationBySlug: vi.fn(),
	moderateStatement: vi.fn(),
	findStatementById: vi.fn()
};
function authorize(
	role: string | null,
	grant?: { conversationId: string; accessLevel: 'viewer' | 'moderator' },
	user: App.Locals['user'] = { id: 'actor', isAnonymous: false } as App.Locals['user']
) {
	const authorization = createOrganizationAuthorization(
		{} as Auth,
		user,
		new Headers(),
		'/statements',
		{
			listConversationGrants: async (organizationId) =>
				organizationId === 'trusted-org' && grant ? [grant] : []
		},
		{
			getOrganizationRole: async (organizationId) =>
				organizationId === 'trusted-org' ? role : null
		}
	);
	mocks.context.mockReturnValue({ repository, authorization });
}

beforeEach(() => {
	vi.resetAllMocks();
	repository.findOrganizationBySlug.mockResolvedValue({ id: 'trusted-org', slug: 'demo' });
	repository.findConversationBySlug.mockResolvedValue({ id: 'trusted-conversation' });
	repository.moderateStatement.mockResolvedValue({
		id: 'opinion',
		eventId: 'retained-ledger-event'
	});
	repository.findStatementById.mockResolvedValue({
		id: 'opinion',
		status: 'published',
		rejectionType: null,
		rejectionComment: null,
		moderatedAt: new Date('2026-10-17T12:00:00Z')
	});
	authorize('moderator');
});

describe('statement inventory/detail shared moderation boundary', () => {
	it.each(['owner', 'admin', 'moderator'])(
		'allows %s using only resolved tenant/conversation IDs',
		async (role) => {
			authorize(role);
			expect(await moderateStatementForRequest(event, input())).toMatchObject({
				status: 'published',
				moderatedAt: '2026-10-17T12:00:00.000Z'
			});
			expect(repository.moderateStatement).toHaveBeenCalledWith({
				organizationId: 'trusted-org',
				conversationId: 'trusted-conversation',
				statementId: 'opinion',
				decision: 'published',
				expectedStatus: 'draft',
				rejectionType: null,
				rejectionComment: null
			});
			expect(repository.findStatementById).toHaveBeenCalledWith(
				'trusted-org',
				'trusted-conversation',
				'opinion'
			);
			expect(invalidate).toHaveBeenCalledOnce();
		}
	);
	it('allows a moderator grant for exactly this conversation', async () => {
		authorize('participant', { conversationId: 'trusted-conversation', accessLevel: 'moderator' });
		await moderateStatementForRequest(event, input());
		expect(repository.moderateStatement).toHaveBeenCalledOnce();
	});
	it.each([
		['viewer', undefined],
		['participant', undefined],
		[null, undefined],
		['participant', { conversationId: 'trusted-conversation', accessLevel: 'viewer' as const }],
		['participant', { conversationId: 'another-conversation', accessLevel: 'moderator' as const }]
	])('denies insufficient or out-of-scope authority: %s %o', async (role, grant) => {
		authorize(role, grant);
		await expect(moderateStatementForRequest(event, input())).rejects.toMatchObject({
			status: 403
		});
		expect(repository.moderateStatement).not.toHaveBeenCalled();
	});
	it('does not carry a conversation grant into another organization', async () => {
		authorize('participant', { conversationId: 'trusted-conversation', accessLevel: 'moderator' });
		repository.findOrganizationBySlug.mockResolvedValue({ id: 'another-org', slug: 'other' });
		await expect(moderateStatementForRequest(event, input())).rejects.toMatchObject({
			status: 403
		});
		expect(repository.moderateStatement).not.toHaveBeenCalled();
	});
	it('denies anonymous accounts', async () => {
		authorize('owner', undefined, { id: 'anonymous', isAnonymous: true } as App.Locals['user']);
		await expect(moderateStatementForRequest(event, input())).rejects.toMatchObject({
			status: 403
		});
		expect(repository.moderateStatement).not.toHaveBeenCalled();
	});
	it.each(['', '   ', 'x'.repeat(2001)])(
		'rejects an empty or oversized custom denial reason',
		async (reason) => {
			await expect(
				moderateStatementForRequest(event, {
					...input(),
					decision: 'rejected',
					rejectionType: 'other',
					rejectionComment: reason
				})
			).rejects.toMatchObject({ status: 400 });
			expect(repository.moderateStatement).not.toHaveBeenCalled();
		}
	);
	it('records the resolved denial reason and returns canonical state without authored text', async () => {
		repository.findStatementById.mockResolvedValue({
			id: 'opinion',
			status: 'rejected',
			rejectionType: 'other',
			rejectionComment: 'Off topic',
			moderatedAt: new Date('2026-10-17T12:00:00Z'),
			body: 'Never editable here'
		});
		const result = await moderateStatementForRequest(event, {
			...input(),
			decision: 'rejected',
			rejectionType: 'other',
			rejectionComment: ' Off topic '
		});
		expect(repository.moderateStatement).toHaveBeenCalledWith(
			expect.objectContaining({
				decision: 'rejected',
				rejectionType: 'other',
				rejectionComment: 'Off topic'
			})
		);
		expect(result).toMatchObject({ status: 'rejected', rejectionComment: 'Off topic' });
		expect(result).not.toHaveProperty('body');
		expect(JSON.stringify(log.mock.calls)).not.toContain('Off topic');
	});
	it('accepts existing predefined reasons, but not invented types', async () => {
		await moderateStatementForRequest(event, {
			...input(),
			decision: 'rejected',
			rejectionType: 'duplicate'
		});
		expect(repository.moderateStatement).toHaveBeenCalledWith(
			expect.objectContaining({ rejectionType: 'duplicate', rejectionComment: expect.any(String) })
		);
		await expect(
			moderateStatementForRequest(event, {
				...input(),
				decision: 'rejected',
				rejectionType: 'invented'
			})
		).rejects.toMatchObject({ status: 400 });
	});
	it.each(['already-reviewed', 'foreign-statement', 'concurrent-review'])(
		'leaves invalid transitions and history to the repository: %s',
		async () => {
			repository.moderateStatement.mockResolvedValue(undefined);
			await expect(moderateStatementForRequest(event, input())).rejects.toMatchObject({
				status: 409
			});
			expect(repository.findStatementById).not.toHaveBeenCalled();
			expect(invalidate).not.toHaveBeenCalled();
		}
	);
	it('defaults legacy input to draft and validates the expected-status precondition', () => {
		expect(input().expectedStatus).toBe('draft');
		expect(
			statementModerationInput.parse({ ...input(), expectedStatus: 'published' }).expectedStatus
		).toBe('published');
		for (const expectedStatus of ['rejected', 'archived', '', null]) {
			expect(statementModerationInput.safeParse({ ...input(), expectedStatus }).success).toBe(
				false
			);
		}
	});
	it('passes explicit published denial through the owning repository and invalidates eligibility', async () => {
		await moderateStatementForRequest(event, {
			...input(),
			expectedStatus: 'published',
			decision: 'rejected',
			rejectionType: 'other',
			rejectionComment: 'Human reason'
		});
		expect(repository.moderateStatement).toHaveBeenCalledWith(
			expect.objectContaining({
				expectedStatus: 'published',
				decision: 'rejected',
				rejectionComment: 'Human reason'
			})
		);
		expect(invalidate).toHaveBeenCalledOnce();
	});
	it('rejects caller tenant/actor IDs, authored text and unsupported decisions at the remote schema', () => {
		for (const extra of [
			{ organizationId: 'foreign' },
			{ conversationId: 'foreign' },
			{ actorId: 'other' },
			{ body: 'rewrite' },
			{ decision: 'archived' }
		]) {
			expect(statementModerationInput.safeParse({ ...input(), ...extra }).success).toBe(false);
		}
	});
});
