import type { PublicReportResult } from '$lib/public-report/contracts';
import { describe, expect, it } from 'vitest';
import {
	conversationAggregateExportFilename,
	createConversationAggregateExport,
	serializeConversationAggregateExportCsv,
	serializeConversationAggregateExportJson
} from './conversation-report-export';

const report: PublicReportResult = {
	resultId: 'result-1',
	voteVersion: 42,
	generatedAt: '2026-08-31T12:00:00.000Z',
	summary: {
		participantCount: 12,
		participantsClustered: 10,
		voteCount: 30,
		statementCount: 1,
		clusterCount: 1,
		startedAt: '2026-08-01T09:00:00.000Z',
		closedAt: null,
		lastVoteAt: '2026-08-31T11:00:00.000Z'
	},
	clusters: [
		{
			id: 'group-1',
			label: '+Group, "One"',
			participantCount: 10,
			centerX: 0.25,
			centerY: -0.5
		}
	],
	map: {
		points: [{ x: 0.1, y: 0.2, clusterId: 'group-1' }],
		me: null
	},
	statementResults: {
		resultId: 'result-1',
		voteVersion: 42,
		generatedAt: '2026-08-31T12:00:00.000Z',
		clusters: [{ id: 'group-1', label: '+Group, "One"' }],
		consensusStatements: [],
		groups: []
	},
	statements: [
		{
			statementId: 'statement-1',
			text: '=SUM(1,2)\n"Quoted"',
			originalLanguage: 'en',
			translations: [{ language: 'cs', text: 'Přeložené tvrzení' }],
			statementNumber: 7,
			consensusRank: 2,
			overall: { agree: 8, disagree: 3, skip: 1 },
			groups: [
				{
					clusterId: 'group-1',
					label: '+Group, "One"',
					agree: 7,
					disagree: 2,
					skip: 1
				}
			]
		}
	]
};

const data = createConversationAggregateExport({
	organization: { slug: 'demo' },
	conversation: { slug: 'public-life', title: '@Public life' },
	report
});

describe('conversation aggregate report export', () => {
	it('creates a versioned aggregate contract without projected participant points', () => {
		expect(data).toMatchObject({
			kind: 'conversation-aggregate-analysis',
			schemaVersion: 1,
			organization: { slug: 'demo' },
			conversation: { slug: 'public-life', title: '@Public life' },
			analysis: {
				resultId: 'result-1',
				voteVersion: 42,
				generatedAt: '2026-08-31T12:00:00.000Z'
			}
		});
		expect(data.clusters).toEqual([
			{ id: 'group-1', label: '+Group, "One"', participantCount: 10 }
		]);
		expect(data).not.toHaveProperty('map');
		expect(data.clusters[0]).not.toHaveProperty('centerX');
		expect(data.clusters[0]).not.toHaveProperty('centerY');
	});

	it('serializes readable JSON with a trailing newline', () => {
		const json = serializeConversationAggregateExportJson(data);
		expect(json.endsWith('\n')).toBe(true);
		expect(JSON.parse(json)).toEqual(data);
		expect(json).not.toContain('"points"');
	});

	it('serializes normalized overall and group CSV rows for every language', () => {
		const csv = serializeConversationAggregateExportCsv(data);
		expect(csv.startsWith('"schema_version","organization_slug"')).toBe(true);
		expect(csv.match(/"overall"/g)).toHaveLength(2);
		expect(csv.match(/"group"/g)).toHaveLength(2);
		expect(csv).toContain('"cs","Přeložené tvrzení"');
		expect(csv).toContain('"8","3","1","12"');
		expect(csv).toContain('"7","2","1","10"');
		expect(csv.endsWith('\r\n')).toBe(true);
	});

	it('quotes CSV values and neutralizes spreadsheet formulas', () => {
		const csv = serializeConversationAggregateExportCsv(data);
		expect(csv).toContain('"\'@Public life"');
		expect(csv).toContain('"\'=SUM(1,2)\n""Quoted"""');
		expect(csv).toContain('"\'+Group, ""One"""');
	});

	it('creates safe deterministic filenames', () => {
		expect(conversationAggregateExportFilename('Public Life!', 'json')).toBe(
			'public-life-analysis.json'
		);
		expect(conversationAggregateExportFilename('***', 'csv')).toBe('conversation-analysis.csv');
	});
});
