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

const otherAnswer = (config: Record<string, unknown>, answer: Record<string, unknown>) => {
	const value = textOrEmpty(answer.otherText);
	if (!value) return '';
	const other = config.other;
	const label =
		other && typeof other === 'object' && 'label' in other
			? textOrEmpty((other as { label: unknown }).label)
			: '';
	return label ? m.conversation_admin_flow_answers_other_value({ label, value }) : value;
};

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
			const other = otherAnswer(input.config, input.answer);
			if (other) return other;
			const value = input.answer.value;
			return typeof value === 'string' && value
				? optionLabel(input.config, value)
				: m.conversation_admin_flow_answers_value_none();
		}
		case 'multiple-select': {
			const values = input.answer.values;
			const labels = Array.isArray(values)
				? values
						.filter((value): value is string => typeof value === 'string' && value.length > 0)
						.map((value) => optionLabel(input.config, value))
				: [];
			const other = otherAnswer(input.config, input.answer);
			if (other) labels.push(other);
			return labels.length > 0 ? labels.join(', ') : m.conversation_admin_flow_answers_value_none();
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
		case 'rating': {
			const value = input.answer.value;
			return typeof value === 'number' && Number.isInteger(value)
				? String(value)
				: m.conversation_admin_flow_answers_value_none();
		}
		default:
			return m.conversation_admin_flow_answers_value_none();
	}
};

const flowCardKindLabels: Record<string, () => string> = {
	agreement: m.conversation_admin_flow_agreement_label,
	'single-select': m.conversation_admin_flow_single_select_label,
	'multiple-select': m.conversation_admin_flow_multiple_select_label,
	'short-text': m.conversation_admin_flow_short_text_label,
	'long-text': m.conversation_admin_flow_long_text_label,
	email: m.conversation_admin_flow_email_label,
	rating: m.conversation_admin_flow_rating_label,
	consent: m.conversation_admin_flow_consent_label,
	text: m.conversation_admin_flow_information_label,
	'sign-in': m.conversation_admin_flow_sign_in_label,
	'cluster-result': m.conversation_admin_flow_cluster_result_label
};

export const flowCardKindLabel = (kind: string) => flowCardKindLabels[kind]?.() ?? kind;
