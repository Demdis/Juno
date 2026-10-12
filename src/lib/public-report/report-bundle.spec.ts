import { describe, expect, it } from 'vitest';
import {
	describeAnalysisConfiguration,
	reportBundleReadme,
	reportBundleTextFiles,
	type ReportBundleInput
} from './report-bundle';
import type { PublicReportResult } from './contracts';

const options = {
	sources: [{ id: 'source-1', name: 'Newsletter' }],
	statements: [
		{ id: 'statement-a', number: 4, body: 'Parks first' },
		{ id: 'statement-b', number: 2, body: 'Bike lanes' }
	],
	flowCards: [
		{
			id: 'card-gender',
			number: 1,
			status: 'active',
			title: 'Gender',
			kind: 'single-select' as const,
			values: [{ value: 'male', label: 'Male' }],
			allowsOther: true,
			otherLabel: 'Self-described'
		},
		{
			id: 'card-agreement',
			number: 3,
			status: 'archived',
			title: 'Transit first',
			kind: 'agreement' as const,
			values: [{ value: 'agree', label: null }],
			allowsOther: false,
			otherLabel: null
		}
	]
};

describe('report bundle', () => {
	it('resolves configuration IDs into readable labels', () => {
		const described = describeAnalysisConfiguration(
			{
				sourceIds: ['source-1', 'source-gone'],
				statementWeights: [
					{ statementId: 'statement-a', weight: 3 },
					{ statementId: 'statement-b', weight: 2 }
				],
				cardAnswerFilters: [
					{ flowCardId: 'card-gender', values: ['male'], includeOther: true },
					{ flowCardId: 'card-agreement', values: ['agree'] }
				]
			},
			options,
			(value) => `label:${value}`
		);
		expect(described.sources).toEqual([
			{ id: 'source-1', name: 'Newsletter' },
			{ id: 'source-gone', name: null }
		]);
		expect(described.statementWeights.map(({ statementNumber }) => statementNumber)).toEqual([
			2, 4
		]);
		expect(described.cardAnswerConditions).toMatchObject([
			{ cardNumber: 1, answers: [{ value: 'male', label: 'Male' }], includesOther: true },
			{ cardNumber: 3, answers: [{ value: 'agree', label: 'label:agree' }] }
		]);
	});

	it('writes a readable configuration summary for editors', () => {
		const described = describeAnalysisConfiguration(
			{ cardAnswerFilters: [{ flowCardId: 'card-gender', values: ['male'], includeOther: true }] },
			options,
			(value) => value
		);
		const readme = reportBundleReadme({
			...baseInput,
			source: {
				kind: 'exploratory-run',
				run: {
					id: 'run-1',
					status: 'succeeded',
					requestedAt: '2026-10-10T00:00:00.000Z',
					completedAt: null,
					targetInputVersion: 3,
					targetVoteVersion: 2
				}
			},
			configuration: {
				schemaVersion: 1,
				revision: null,
				configuration: { cardAnswerFilters: [] },
				described
			}
		});
		expect(readme).toContain('Analysis run: run-1');
		expect(readme).toContain('Card #1 “Gender”: any of Male, Self-described (any text)');
		expect(readme).toContain('Sources: all participants');
		expect(readme).toContain('configuration.json');
		expect(readme).toContain('charts/statement-001.png – Statement #1');
	});

	it('keeps public bundles to what the public report shows', () => {
		const files = reportBundleTextFiles({ ...baseInput, source: { kind: 'public-report' } });
		expect(Object.keys(files).toSorted()).toEqual([
			'README.txt',
			'analysis.json',
			'statements.csv'
		]);
		const readme = files['README.txt']!;
		expect(readme).toContain('Report – Conversation');
		expect(readme).toContain('Participants: 5');
		expect(readme).toContain('Started: 2026-09-01');
		expect(readme).not.toMatch(/configuration|Clustered participants|Analysis run|Sources/i);
	});

	it('leaves out deselected parts and lists only included files in the README', () => {
		const files = reportBundleTextFiles({
			...baseInput,
			parts: { data: false, readme: true },
			chartLanguage: 'cs'
		});
		expect(Object.keys(files)).toEqual(['README.txt']);
		const readme = files['README.txt']!;
		expect(readme).toContain('Chart language: cs');
		expect(readme).not.toContain('statements.csv');
		expect(readme).not.toContain('analysis.json');

		const dataOnly = reportBundleTextFiles({ ...baseInput, parts: { data: true, readme: false } });
		expect(Object.keys(dataOnly).toSorted()).toEqual(['analysis.json', 'statements.csv']);
	});

	it('adds configuration.json for saved reports only when configuration is provided', () => {
		const configuration = {
			schemaVersion: 1,
			revision: 4,
			configuration: { sourceIds: ['source-1'] },
			described: describeAnalysisConfiguration({ sourceIds: ['source-1'] }, options, (v) => v)
		};
		const files = reportBundleTextFiles({
			...baseInput,
			source: { kind: 'saved-report' },
			configuration
		});
		expect(files['README.txt']).toContain('Configuration (revision 4)');
		expect(files['README.txt']).toContain('- Newsletter');
		expect(JSON.parse(files['configuration.json']!)).toMatchObject({
			source: 'saved-report',
			configurationRevision: 4,
			configuration: { sourceIds: ['source-1'] }
		});
	});
});

const baseInput: ReportBundleInput = {
	source: { kind: 'public-report' },
	organization: { slug: 'org' },
	conversation: { slug: 'conversation', title: 'Conversation' },
	configuration: null,
	report: {
		resultId: 'result-1',
		voteVersion: 2,
		generatedAt: '2026-10-10T00:00:00.000Z',
		summary: {
			participantCount: 5,
			participantsClustered: 5,
			voteCount: 40,
			statementCount: 8,
			clusterCount: 2,
			startedAt: '2026-09-01T00:00:00.000Z',
			closedAt: null,
			lastVoteAt: null
		},
		clusters: [],
		map: { points: [], me: null },
		statementResults: { groups: [], consensusStatements: [] },
		statements: []
	} as unknown as PublicReportResult,
	charts: [{ path: 'charts/statement-001.png', title: 'Statement #1' }],
	exportedAt: new Date('2026-10-10T01:00:00.000Z')
};
