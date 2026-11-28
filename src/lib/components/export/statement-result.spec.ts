import { describe, expect, it } from 'vitest';
import {
	defaultStatementExportLegend,
	statementExportGridTemplate,
	statementExportRowSummary,
	statementExportSegments
} from './statement-result';

describe('statement export segments', () => {
	it('turns vote counts into visible rounded percentages', () => {
		expect(statementExportSegments({ agree: 63, disagree: 25, skip: 12 })).toEqual([
			{ key: 'agree', percent: 63, count: 63 },
			{ key: 'disagree', percent: 25, count: 25 },
			{ key: 'skip', percent: 12, count: 12 }
		]);
	});

	it('hides empty choices and an empty row', () => {
		expect(statementExportSegments({ agree: 10, disagree: 0, skip: 0 })).toEqual([
			{ key: 'agree', percent: 100, count: 10 }
		]);
		expect(statementExportSegments({ agree: 0, disagree: 0, skip: 0 })).toEqual([]);
	});

	it('builds a proportional grid and a readable summary', () => {
		const segments = statementExportSegments({ agree: 86, disagree: 14, skip: 0 });
		expect(statementExportGridTemplate(segments)).toBe('86fr 14fr');
		expect(statementExportRowSummary('Group B', segments, defaultStatementExportLegend)).toBe(
			'Group B: 86% agreed, 14% disagreed'
		);
	});
});
