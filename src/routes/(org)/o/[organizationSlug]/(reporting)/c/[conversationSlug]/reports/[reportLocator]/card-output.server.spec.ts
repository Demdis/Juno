import { beforeEach, describe, expect, it, vi } from 'vitest';
import { load } from './+page.server';

const mocks = vi.hoisted(() => ({
	context: vi.fn(),
	resolve: vi.fn(),
	permission: vi.fn(),
	canonical: vi.fn(),
	saved: vi.fn(),
	database: vi.fn(),
	factory: vi.fn(),
	read: vi.fn(),
	bundle: vi.fn()
}));
vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsContext: mocks.context
}));
vi.mock('$lib/server/db/env', () => ({ organizationDbFromEnv: mocks.database }));
vi.mock('$lib/server/repositories/analysis-card-output', () => ({
	createAnalysisCardOutputRepository: mocks.factory
}));
vi.mock('$lib/server/report-bundle-configuration', () => ({
	loadSavedReportBundleConfiguration: mocks.bundle
}));
vi.mock('$lib/server/conversation-live', () => ({
	loadPublishedUnpersonalizedPublicReport: mocks.canonical,
	loadUnpersonalizedPublicReportForResult: mocks.saved
}));
const resolved = {
	conversationId: 'trusted-conversation',
	reportId: 'saved-report',
	reportName: 'Public name',
	visibility: 'public',
	title: 'Conversation',
	defaultLanguage: 'en',
	additionalLanguages: [],
	reportContent: {},
	usesCanonicalAnalysis: false,
	activeResultId: 'pointer-result',
	outputCardIds: ['selected'],
	internalNote: 'private note',
	configuration: { sourceIds: ['private-source'] },
	createdByUserId: 'private-actor'
};
const event = (user: { isAnonymous: boolean } | null = null) => ({
	locals: { user },
	parent: async () => ({ organization: { id: 'trusted-org' } }),
	params: { conversationSlug: 'conversation', reportLocator: 'locator' },
	url: new URL(
		'https://example.test/report?resultId=attacker&outputCardIds=secret&organizationId=attacker'
	),
	platform: { env: {} },
	setHeaders: vi.fn()
});
beforeEach(() => {
	vi.resetAllMocks();
	mocks.context.mockReturnValue({
		reports: { resolveForViewing: mocks.resolve },
		authorization: { hasConversationPermission: mocks.permission }
	});
	mocks.resolve.mockResolvedValue({ ...resolved });
	mocks.bundle.mockResolvedValue(null);
	mocks.saved.mockResolvedValue({ resultId: 'actual-result', map: { me: null } });
	mocks.canonical.mockResolvedValue({ resultId: 'actual-canonical', map: { me: null } });
	mocks.database.mockReturnValue('db');
	mocks.factory.mockReturnValue({ read: mocks.read });
	mocks.read.mockResolvedValue({
		status: 'available',
		resultId: 'actual-result',
		outputs: [],
		unavailableCardIds: []
	});
});
describe('saved report aggregate output authorization', () => {
	it.each([
		{ user: null, feedbackEnabled: false },
		{ user: { isAnonymous: true }, feedbackEnabled: false },
		{ user: { isAnonymous: false }, feedbackEnabled: true }
	])(
		'returns feedbackEnabled=$feedbackEnabled for user=$user',
		async ({ user, feedbackEnabled }) => {
			expect(await load(event(user) as never)).toMatchObject({ feedbackEnabled });
		}
	);
	it('allows anonymous public viewing, binds actual returned result after authorization, ignores URL identifiers', async () => {
		const request = event();
		await load(request as never);
		expect(mocks.resolve).toHaveBeenCalledWith('trusted-org', 'conversation', 'locator');
		expect(mocks.permission).not.toHaveBeenCalled();
		expect(mocks.factory).toHaveBeenCalledWith('db', {
			organizationId: 'trusted-org',
			conversationId: 'trusted-conversation',
			resultId: 'actual-result'
		});
		expect(mocks.read).toHaveBeenCalledWith(['selected']);
		expect(request.setHeaders).toHaveBeenCalledWith(
			expect.objectContaining({ 'cache-control': 'private, no-store' })
		);
	});
	it('allows private viewers only with scoped report read', async () => {
		mocks.resolve.mockResolvedValue({ ...resolved, visibility: 'private' });
		mocks.permission.mockResolvedValue(true);
		await load(event() as never);
		expect(mocks.permission).toHaveBeenCalledWith('trusted-org', 'trusted-conversation', {
			report: ['read']
		});
		expect(mocks.read).toHaveBeenCalledTimes(1);
	});
	it.each(['anonymous-private', 'unauthorized-private', 'cross-tenant', 'missing', 'deleted'])(
		'404 %s before reading results or aggregates',
		async (kind) => {
			mocks.resolve.mockResolvedValue(
				kind.includes('private') ? { ...resolved, visibility: 'private' } : null
			);
			mocks.permission.mockResolvedValue(false);
			await expect(load(event() as never)).rejects.toMatchObject({ status: 404 });
			expect(mocks.saved).not.toHaveBeenCalled();
			expect(mocks.factory).not.toHaveBeenCalled();
			expect(mocks.bundle).not.toHaveBeenCalled();
		}
	);
	it('default-off performs no aggregate read, irrespective of input filters or newly added cards', async () => {
		mocks.resolve.mockResolvedValue({ ...resolved, outputCardIds: [] });
		expect(await load(event() as never)).toMatchObject({ cardOutput: null });
		expect(mocks.factory).not.toHaveBeenCalled();
	});
	it('canonical presentation also binds the actual canonical report result', async () => {
		mocks.resolve.mockResolvedValue({ ...resolved, usesCanonicalAnalysis: true });
		await load(event() as never);
		expect(mocks.factory).toHaveBeenCalledWith(
			'db',
			expect.objectContaining({ resultId: 'actual-canonical' })
		);
		expect(mocks.saved).not.toHaveBeenCalled();
	});
	it('passes honest old-result/new-card unavailability without substituting canonical answers', async () => {
		const unavailable = {
			status: 'unavailable',
			resultId: 'actual-result',
			reason: 'projection-unavailable',
			unavailableCardIds: ['new-card']
		};
		mocks.resolve.mockResolvedValue({ ...resolved, outputCardIds: ['new-card'] });
		mocks.read.mockResolvedValue(unavailable);
		expect(await load(event() as never)).toMatchObject({ cardOutput: unavailable });
		expect(mocks.read).toHaveBeenCalledWith(['new-card']);
		expect(mocks.canonical).not.toHaveBeenCalled();
	});
	it('does not read card output before a report is ready', async () => {
		mocks.saved.mockResolvedValue(null);
		expect(await load(event() as never)).toMatchObject({ report: null, cardOutput: null });
		expect(mocks.factory).not.toHaveBeenCalled();
	});
	it('serializes a safe name, not internal notes, input configuration, actors or browser fields', async () => {
		const result = await load(event() as never);
		expect(result).toMatchObject({ reportName: 'Public name', bundleConfiguration: null });
		const serialized = JSON.stringify(result);
		for (const banned of [
			'internalNote',
			'configuration',
			'createdByUserId',
			'participantId',
			'rawAnswers',
			'textSamples',
			'private note',
			'private-source',
			'private-actor',
			'attacker',
			'outputCardIds'
		])
			expect(serialized).not.toContain(banned);
	});
});
