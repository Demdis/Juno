import { describe, expect, it } from 'vitest';
import { parseExploratoryAnalysisForm } from './conversation-exploratory-analysis-form';

describe('parseExploratoryAnalysisForm', () => {
	it('keeps selected sources and only non-empty weight controls', () => {
		const formData = new FormData();
		formData.append('sourceId', 'source-b');
		formData.append('sourceId', 'source-a');
		formData.append('channel', 'live demo');
		formData.append('weight:statement-a', '3');
		formData.append('weight:statement-b', '');

		expect(parseExploratoryAnalysisForm(formData)).toEqual({
			sourceIds: ['source-b', 'source-a'],
			channels: ['live demo'],
			statementWeights: [{ statementId: 'statement-a', weight: 3 }]
		});
	});

	it('groups card answer checkboxes by card', () => {
		const formData = new FormData();
		formData.append('cardAnswer:card-gender', 'male');
		formData.append('cardAnswer:card-education', 'high-school');
		formData.append('cardAnswer:card-education', 'university');
		formData.append('cardAnswerOther:card-commute', 'on');

		expect(parseExploratoryAnalysisForm(formData)).toEqual({
			sourceIds: [],
			statementWeights: [],
			cardAnswerFilters: [
				{ flowCardId: 'card-gender', values: ['male'] },
				{ flowCardId: 'card-education', values: ['high-school', 'university'] },
				{ flowCardId: 'card-commute', includeOther: true }
			]
		});
	});
});
