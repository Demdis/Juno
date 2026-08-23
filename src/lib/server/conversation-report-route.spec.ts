import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const routeSource = readFileSync(
	'src/routes/(org)/o/[organizationSlug]/(reporting)/c/[conversationSlug]/reports/[reportLocator]/+page.server.ts',
	'utf8'
);
const adminAnalysisRouteSource = readFileSync(
	'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/+page.server.ts',
	'utf8'
);
const hooksSource = readFileSync('src/hooks.server.ts', 'utf8');

describe('conversation report variant route boundary', () => {
	it('stays outside participation and sets privacy headers', () => {
		expect(routeSource).not.toContain('resolveConversationParticipation');
		expect(routeSource).not.toContain('ensureAnonymousParticipantCookie');
		expect(routeSource).toContain("'cache-control': 'private, no-store'");
		expect(routeSource).toContain("'x-robots-tag': 'noindex, nofollow'");
		expect(routeSource).toContain('canViewConversationReport');
		expect(hooksSource).toContain("routeId.includes('/(reporting)/')");
		expect(hooksSource).toContain("'/admin/conversations/[conversationSlug]/report'");
		expect(routeSource).toContain('resolved.usesCanonicalAnalysis');
		expect(routeSource).toContain('loadUnpersonalizedPublicReportForResult');
	});

	it('loads source analytics only through the private admin analysis boundary', () => {
		expect(adminAnalysisRouteSource).toContain('listConversationSourceSummary');
		expect(adminAnalysisRouteSource).toContain('listConversationSourceClusterSummary');
		expect(adminAnalysisRouteSource).toContain('permissions.canReadSources');
		expect(routeSource).not.toContain('listConversationSourceSummary');
		expect(routeSource).not.toContain('listConversationSourceClusterSummary');
	});
});
