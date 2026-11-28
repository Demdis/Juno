/** URL state is private administration context, not a credential or a publication locator.
 * Output selection is deliberately separate from the numerical input configuration.
 */
export const workspaceParameters = (form: FormData): URLSearchParams => {
	const parameters = new URLSearchParams({ workspace: '1' });
	for (const [key, value] of form) {
		if (
			typeof value === 'string' &&
			(key === 'sourceId' ||
				key === 'channel' ||
				key === 'outputCardId' ||
				key.startsWith('weight:') ||
				key.startsWith('cardAnswer:') ||
				key.startsWith('cardAnswerOther:')) &&
			value !== ''
		)
			parameters.append(key, value);
	}
	parameters.sort();
	return parameters;
};

export const workspaceForm = (parameters: URLSearchParams): FormData => {
	if (parameters.toString().length > 32_768) throw new Error('configuration-invalid');
	const form = new FormData();
	for (const [key, value] of parameters) {
		if (key === '/run' && value === '') continue;
		if (key === 'workspace' && value === '1') continue;
		if (!(
			key === 'sourceId' ||
			key === 'channel' ||
			key === 'outputCardId' ||
			key.startsWith('weight:') ||
			key.startsWith('cardAnswer:') ||
			key.startsWith('cardAnswerOther:')
		)) {
			throw new Error('configuration-invalid');
		}
		if (!value || key.endsWith(':')) throw new Error('configuration-invalid');
		form.append(key, value);
	}
	return form;
};

export const workspaceHref = (path: string, form: FormData): string => {
	const query = workspaceParameters(form).toString();
	return `${path}${query ? `?${query}` : ''}`;
};

export const frozenWorkspaceForm = (
	configuration: {
		sourceIds?: string[];
		channels?: string[];
		statementWeights?: { statementId: string; weight: number }[];
		cardAnswerFilters?: { flowCardId: string; values?: string[]; includeOther?: boolean }[];
	},
	outputCardIds: string[] = []
): FormData => {
	const form = new FormData();
	for (const id of configuration.sourceIds ?? []) form.append('sourceId', id);
	for (const channel of configuration.channels ?? []) form.append('channel', channel);
	for (const { statementId, weight } of configuration.statementWeights ?? []) {
		form.append(`weight:${statementId}`, String(weight));
	}
	for (const { flowCardId, values, includeOther } of configuration.cardAnswerFilters ?? []) {
		for (const value of values ?? []) form.append(`cardAnswer:${flowCardId}`, value);
		if (includeOther) form.append(`cardAnswerOther:${flowCardId}`, 'on');
	}
	for (const id of outputCardIds) form.append('outputCardId', id);
	return form;
};
