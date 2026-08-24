import { describe, expect, it } from 'vitest';
import { parseExploratoryAnalysisForm } from './conversation-exploratory-analysis-form';

describe('parseExploratoryAnalysisForm', () => {
	it('keeps selected sources and only non-empty weight controls', () => {
		const formData = new FormData();
		formData.append('sourceId', 'source-b');
		formData.append('sourceId', 'source-a');
		formData.append('weight:statement-a', '3');
		formData.append('weight:statement-b', '');

		expect(parseExploratoryAnalysisForm(formData)).toEqual({
			sourceIds: ['source-b', 'source-a'],
			statementWeights: [{ statementId: 'statement-a', weight: 3 }]
		});
	});
});
