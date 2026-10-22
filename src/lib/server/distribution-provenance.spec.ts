import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resolveConversationParticipation } from './conversation-participation';
import { initializeConversationEmbed } from './conversation-embed-runtime';

const { conversationRepository, embedRepository } = vi.hoisted(() => ({
	conversationRepository: {
		findConversation: vi.fn(),
		ensureParticipant: vi.fn(),
		ensureConversationAttribution: vi.fn(),
		getState: vi.fn()
	},
	embedRepository: { resolvePlacement: vi.fn(), issueResumeCredential: vi.fn() }
}));
vi.mock('$lib/server/db/env', () => ({
	controlDbFromEnv: vi.fn(),
	organizationDbFromEnv: vi.fn()
}));
vi.mock('$lib/server/repositories/participant-context', () => ({
	createParticipantContextRepository: () => ({
		findOrganizationBySlug: async () => ({ id: 'trusted-org', slug: 'demo' })
	})
}));
vi.mock('$lib/server/repositories/participant-conversation', () => ({
	createParticipantConversationRepository: () => conversationRepository
}));
vi.mock('$lib/server/repositories/participant-conversation-embeds', () => ({
	createParticipantConversationEmbedsRepository: () => embedRepository,
	createHmacExternalSubjectDigester: vi.fn(),
	ParticipantConversationEmbedError: class extends Error {}
}));
vi.mock('$lib/server/statement-moderation', () => ({ createStatementModerationService: vi.fn() }));
vi.mock('$lib/server/statement-moderation-typesafe', () => ({
	resolveStatementModerationProvider: vi.fn()
}));
vi.mock('$lib/server/text-translation', () => ({
	createTextTranslationService: vi.fn(),
	developmentTextTranslationProvider: {}
}));

const locator = { organizationSlug: 'demo', conversationSlug: 'discussion' };
function request(path: string) {
	return {
		platform: { env: { BETTER_AUTH_SECRET: 'test-secret-that-is-at-least-32-characters' } },
		request: new Request(`https://juno.test${path}`),
		cookies: { get: () => '00000000-0000-4000-8000-000000000001' },
		locals: { user: null, log: { set: vi.fn() } }
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	conversationRepository.findConversation.mockResolvedValue({
		id: 'trusted-conversation',
		organizationId: 'trusted-org',
		slug: 'discussion',
		status: 'open',
		accessMode: 'public_listed',
		authenticationRequired: false
	});
	conversationRepository.ensureParticipant.mockResolvedValue({
		id: 'resolved-participant',
		created: true
	});
	conversationRepository.getState.mockResolvedValue({ status: 'completed' });
	embedRepository.resolvePlacement.mockResolvedValue({
		sourceSlug: 'publisher',
		channel: 'Article sidebar',
		hostIdentityEligible: false
	});
	embedRepository.issueResumeCredential.mockResolvedValue({
		credential: 'resume-credential',
		expiresAt: new Date('2027-01-01')
	});
});

describe('distribution provenance transport (repository remains authoritative)', () => {
	it.each(['', '/report'])(
		'passes hosted %s source and arbitrary channel hints separately to the canonical repository',
		async (suffix) => {
			const event = request(
				`/o/demo/c/discussion${suffix}?source=publisher&channel=Article+sidebar&sourceId=forged&participantId=forged&organizationId=forged`
			);
			await resolveConversationParticipation(
				event as unknown as Parameters<typeof resolveConversationParticipation>[0],
				locator
			);
			expect(conversationRepository.ensureConversationAttribution).toHaveBeenCalledExactlyOnceWith(
				'trusted-org',
				'trusted-conversation',
				'resolved-participant',
				{ sourceSlug: 'publisher', channel: 'Article sidebar', participantCreated: true }
			);
		}
	);

	it('takes embed attribution from the authorized placement rather than forged frame query parameters', async () => {
		const event = request('/o/demo/c/discussion/embed/placement?source=forged&channel=forged');
		await initializeConversationEmbed(
			event as unknown as Parameters<typeof initializeConversationEmbed>[0],
			{
				...locator,
				embedLocator: 'placement',
				parentOrigin: 'https://publisher.test'
			}
		);
		expect(embedRepository.resolvePlacement).toHaveBeenCalledExactlyOnceWith({
			organizationId: 'trusted-org',
			conversationId: 'trusted-conversation',
			locator: 'placement',
			origin: 'https://publisher.test'
		});
		expect(conversationRepository.ensureConversationAttribution).toHaveBeenCalledExactlyOnceWith(
			'trusted-org',
			'trusted-conversation',
			'resolved-participant',
			{ sourceSlug: 'publisher', channel: 'Article sidebar', participantCreated: true }
		);
	});
});
