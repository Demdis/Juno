import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

const { resolveFramePolicy, setHeaders } = vi.hoisted(() => ({
	resolveFramePolicy: vi.fn(),
	setHeaders: vi.fn()
}));
vi.mock('$lib/server/db/env', () => ({
	controlDbFromEnv: vi.fn(),
	organizationDbFromEnv: vi.fn()
}));
vi.mock('$lib/server/repositories/participant-context', () => ({
	createParticipantContextRepository: () => ({
		findOrganizationBySlug: async () => ({ id: 'org', slug: 'demo org' })
	})
}));
vi.mock('$lib/server/repositories/participant-conversation', () => ({
	createParticipantConversationRepository: () => ({
		findConversation: async () => ({
			id: 'conversation',
			slug: 'discussion/name',
			title: 'Discussion',
			status: 'open'
		})
	})
}));
vi.mock('$lib/server/repositories/participant-conversation-embeds', () => ({
	createParticipantConversationEmbedsRepository: () => ({ resolveFramePolicy }),
	ParticipantConversationEmbedError: class extends Error {}
}));

beforeEach(() => {
	vi.clearAllMocks();
	resolveFramePolicy.mockResolvedValue({
		sourceSlug: 'publisher',
		channel: 'Článok & QR',
		frameAncestors: 'https://publisher.test'
	});
});

describe('embed canonical hosted link', () => {
	it('uses resolved placement hints, not forged URL parameters or embed credentials', async () => {
		const event = {
			params: {
				organizationSlug: 'demo org',
				conversationSlug: 'discussion/name',
				embedLocator: 'placement'
			},
			platform: { env: {} },
			setHeaders,
			url: new URL(
				'https://juno.test/embed?source=forged&channel=forged&resumeCredential=secret&token=secret&externalSubject=secret&parentOrigin=https://evil.test'
			)
		};
		const result = await load(event as unknown as Parameters<typeof load>[0]);
		expect(result).toMatchObject({
			canonicalHref:
				'/o/demo%20org/c/discussion%2Fname?channel=%C4%8Cl%C3%A1nok+%26+QR&source=publisher'
		});
		expect(resolveFramePolicy).toHaveBeenCalledExactlyOnceWith({
			organizationId: 'org',
			conversationId: 'conversation',
			locator: 'placement'
		});
		expect(setHeaders).toHaveBeenCalledWith({
			'content-security-policy': 'frame-ancestors https://publisher.test'
		});
	});

	it('retains a direct hosted link for an untracked placement', async () => {
		resolveFramePolicy.mockResolvedValue({
			sourceSlug: null,
			channel: null,
			frameAncestors: "'self'"
		});
		const result = await load({
			params: {
				organizationSlug: 'demo org',
				conversationSlug: 'discussion/name',
				embedLocator: 'placement'
			},
			platform: { env: {} },
			setHeaders
		} as unknown as Parameters<typeof load>[0]);
		expect(result).toMatchObject({ canonicalHref: '/o/demo%20org/c/discussion%2Fname' });
	});
});
