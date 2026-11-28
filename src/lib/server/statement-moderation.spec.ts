import { describe, expect, it } from 'vitest';
import {
	createStatementModerationService,
	mockStatementModerationProvider
} from './statement-moderation';
import {
	isStatementModerationVerdict,
	statementModerationSeverity,
	suggestedRejectionTypeForReasons
} from '$lib/statement-moderation';

describe('statement moderation service', () => {
	it('returns null when no provider is configured', async () => {
		const service = createStatementModerationService();
		await expect(service.assess({ text: 'Hello world', language: 'en' })).resolves.toBeNull();
	});

	it('accepts mock provider assessments', async () => {
		const service = createStatementModerationService(mockStatementModerationProvider);
		const assessment = await service.assess({ text: 'Hello world', language: 'en' });
		expect(assessment).not.toBeNull();
		expect(isStatementModerationVerdict(assessment!.verdict)).toBe(true);
		if (assessment!.verdict === 'ok') expect(assessment!.reasons).toEqual([]);
	});

	it('flags question-shaped statements for review in the mock', async () => {
		const service = createStatementModerationService(mockStatementModerationProvider);
		const assessment = await service.assess({ text: 'What should we do?', language: 'en' });
		expect(assessment).toMatchObject({ verdict: 'needs-review', reasons: ['question'] });
	});

	it('rejects invalid provider verdicts', async () => {
		const service = createStatementModerationService({
			async assessStatement() {
				return {
					verdict: 'bad',
					reasons: [],
					confidence: null,
					model: 'broken'
				} as unknown as { verdict: 'ok'; reasons: []; confidence: null; model: string };
			}
		});
		await expect(service.assess({ text: 'Hi', language: 'en' })).rejects.toThrow(/invalid verdict/);
	});

	it('orders flagged before needs-review before ok', () => {
		expect(statementModerationSeverity['flagged']).toBeLessThan(
			statementModerationSeverity['needs-review']
		);
		expect(statementModerationSeverity['needs-review']).toBeLessThan(
			statementModerationSeverity['ok']
		);
	});

	it('suggests the matching human rejection type', () => {
		expect(suggestedRejectionTypeForReasons(['vulgarity'])).toBe('vulgar');
		expect(suggestedRejectionTypeForReasons(['unknown-future-reason'])).toBeNull();
		expect(suggestedRejectionTypeForReasons([])).toBeNull();
	});
});
