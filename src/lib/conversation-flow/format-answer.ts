import * as m from '$lib/paraglide/messages';

export const flowCardTitle = (config: Record<string, unknown>, fallback: string) => {
	const candidate = config.title ?? config.prompt ?? config.label;
	return typeof candidate === 'string' && candidate.trim() ? candidate.trim() : fallback;
};

const optionLabel = (config: Record<string, unknown>, value: string) => {
	const options = Array.isArray(config.options) ? config.options : [];
	const match = options.find(
		(option) =>
			option &&
			typeof option === 'object' &&
			'value' in option &&
			String((option as { value: unknown }).value) === value
	);
	if (match && typeof match === 'object' && 'label' in match) {
		const label = (match as { label: unknown }).label;
		if (typeof label === 'string' && label.trim()) return label;
	}
	return value;
};

const textOrEmpty = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

export const formatFlowCardAnswer = (input: {
	kind: string;
	answer: Record<string, unknown> | null;
	config: Record<string, unknown>;
}) => {
	if (input.kind === 'text' || input.kind === 'cluster-result' || input.answer === null) {
		return input.kind === 'text' || input.kind === 'cluster-result'
			? m.conversation_admin_flow_answers_value_acknowledged()
			: m.conversation_admin_flow_answers_value_none();
	}

	switch (input.kind) {
		case 'agreement': {
			const value = input.answer.value;
			if (value === 'agree') return m.conversation_action_agree();
			if (value === 'disagree') return m.conversation_action_disagree();
			if (value === 'skip') return m.conversation_action_skip();
			return m.conversation_admin_flow_answers_value_none();
		}
		case 'single-select': {
			const value = input.answer.value;
			return typeof value === 'string' && value
				? optionLabel(input.config, value)
				: m.conversation_admin_flow_answers_value_none();
		}
		case 'multiple-select': {
			const values = input.answer.values;
			if (!Array.isArray(values) || values.length === 0) {
				return m.conversation_admin_flow_answers_value_none();
			}
			return values
				.filter((value): value is string => typeof value === 'string' && value.length > 0)
				.map((value) => optionLabel(input.config, value))
				.join(', ');
		}
		case 'short-text':
		case 'long-text':
		case 'email': {
			const value = textOrEmpty(input.answer.value);
			return value || m.conversation_admin_flow_answers_value_none();
		}
		case 'consent':
			return input.answer.value === true
				? m.conversation_admin_flow_answers_value_agreed()
				: m.conversation_admin_flow_answers_value_none();
		default:
			return m.conversation_admin_flow_answers_value_none();
	}
};
