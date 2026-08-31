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
const exploratoryRouteSource = readFileSync(
	'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/explore/+page.server.ts',
	'utf8'
);
const exploratoryRunRouteSource = readFileSync(
	'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/runs/[runId]/+page.server.ts',
	'utf8'
);
const exploratoryRunRemoteSource = readFileSync(
	'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/runs/[runId]/run.remote.ts',
	'utf8'
);
const aggregateExportSource = readFileSync(
	'src/lib/server/conversation-aggregate-export.ts',
	'utf8'
);
const aggregateJsonRouteSource = readFileSync(
	'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/export.json/+server.ts',
	'utf8'
);
const aggregateCsvRouteSource = readFileSync(
	'src/routes/(org)/o/[organizationSlug]/admin/conversations/[conversationSlug]/report/statements.csv/+server.ts',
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

	it('keeps exploratory analysis private and outside participation', () => {
		for (const source of [exploratoryRouteSource, exploratoryRunRouteSource]) {
			expect(source).not.toContain('resolveConversationParticipation');
			expect(source).not.toContain('ensureAnonymousParticipantCookie');
			expect(source).toContain("'cache-control': 'private, no-store'");
			expect(source).toContain('createRequestOrganizationsContext');
		}
		expect(exploratoryRunRouteSource).toContain('loadUnpersonalizedPublicReportForResult');
		expect(exploratoryRunRemoteSource).not.toContain('resolveConversationParticipation');
		expect(exploratoryRunRemoteSource).toContain('createRequestOrganizationsContext');
		expect(exploratoryRunRemoteSource).toContain('exploratoryAnalyses.getRun');
	});

	it('loads source analytics only through the private admin analysis boundary', () => {
		expect(adminAnalysisRouteSource).toContain('listConversationSourceSummary');
		expect(adminAnalysisRouteSource).toContain('listConversationSourceClusterSummary');
		expect(adminAnalysisRouteSource).toContain('permissions.canReadSources');
		expect(routeSource).not.toContain('listConversationSourceSummary');
		expect(routeSource).not.toContain('listConversationSourceClusterSummary');
	});

	it('keeps aggregate downloads viewer-authorized and unpersonalized', () => {
		expect(aggregateExportSource).toContain('requireConversationPermission');
		expect(aggregateExportSource).toContain("report: ['read']");
		expect(aggregateExportSource).toContain('loadPublishedUnpersonalizedPublicReport');
		expect(aggregateExportSource).not.toContain('resolveConversationParticipation');
		expect(aggregateExportSource).not.toContain('loadPublishedPublicReport(');

		for (const source of [aggregateJsonRouteSource, aggregateCsvRouteSource]) {
			expect(source).toContain('loadAuthorizedConversationAggregateExport');
			expect(source).toContain("'cache-control': 'private, no-store'");
			expect(source).toContain("'content-disposition'");
			expect(source).toContain("'x-content-type-options': 'nosniff'");
			expect(source).not.toContain('resolveConversationParticipation');
		}
	});
});
