import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const route =
	'src/routes/(org)/o/[organizationSlug]/(embed)/c/[conversationSlug]/embed/[embedLocator]';
const loadSource = readFileSync(`${route}/+page.server.ts`, 'utf8');
const remoteSource = readFileSync(`${route}/embed.remote.ts`, 'utf8');
const runtimeSource = readFileSync('src/lib/server/conversation-embed-runtime.ts', 'utf8');
const hooksSource = readFileSync('src/hooks.server.ts', 'utf8');

describe('public conversation embed route boundary', () => {
	it('loads placement policy without participant creation and applies non-indexed private headers', () => {
		expect(loadSource).toContain('resolveFramePolicy');
		expect(loadSource).not.toContain('ensureParticipant');
		expect(loadSource).not.toContain('resolveConversationParticipation');
		expect(loadSource).toContain("'cache-control': 'private, no-store'");
		expect(loadSource).toContain("'referrer-policy': 'no-referrer'");
		expect(loadSource).toContain("'x-robots-tag': 'noindex, nofollow, noarchive'");
		expect(loadSource).toContain('frame-ancestors');
	});

	it('keeps credentials in strict remote inputs and re-resolves every operation', () => {
		expect(remoteSource).toContain('initializeConversationEmbed');
		expect(remoteSource).toContain('refreshConversationEmbed');
		expect(remoteSource).toContain('submitConversationEmbedCard');
		expect(runtimeSource).toContain('resolvePlacement');
		expect(runtimeSource).toContain('redeemResumeCredential');
		expect(runtimeSource).toContain('issueResumeCredential');
		expect(runtimeSource).toContain('resolveHostSubject');
		expect(runtimeSource).toContain('ensureConversationAttribution');
		expect(runtimeSource).toContain('runtime.conversationRepository.getState');
		expect(runtimeSource).toContain('runtime.conversationRepository.submit');
		expect(runtimeSource).not.toContain('select from vote');
	});

	it('excludes embeds from participant cookies and sets mutually exclusive frame policy', () => {
		expect(hooksSource).toContain("routeId.includes('/(embed)/')");
		expect(hooksSource).toContain("frame-ancestors 'self'");
		expect(hooksSource).toContain("frame-ancestors 'none'");
		expect(hooksSource).toContain("headers.delete('x-frame-options')");
	});
});
