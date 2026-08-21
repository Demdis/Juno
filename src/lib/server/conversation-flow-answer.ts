import type {
	ConversationAnswer,
	ConversationCard,
	ConversationValidationError
} from '$lib/conversation-voting/contracts';

type MetadataCard = Exclude<
	ConversationCard,
	{ kind: 'statement' | 'text' | 'sign-in' | 'cluster-result' }
>;
type MetadataAnswer = Extract<ConversationAnswer, { kind: MetadataCard['kind'] }>;

export type ValidatedMetadataAnswer = {
	kind: MetadataCard['kind'];
	answer: Record<string, unknown>;
};

export type FlowAnswerValidation =
	| { valid: true; metadata?: ValidatedMetadataAnswer }
	| ({ valid: false } & ConversationValidationError);

const invalid = (
	code: ConversationValidationError['code'],
	message: string,
	count?: number
): FlowAnswerValidation => ({
	valid: false,
	code,
	message,
	...(count === undefined ? {} : { count })
});
const valid = (metadata?: ValidatedMetadataAnswer): FlowAnswerValidation => ({
	valid: true,
	metadata
});

const normalizeOptionalText = (value: string | null) => {
	const normalized = value?.trim() ?? '';
	return normalized || null;
};

export function validateFlowCardAnswer(
	card: Exclude<ConversationCard, { kind: 'statement' }>,
	answer: Exclude<ConversationAnswer, { kind: 'statement' }>
): FlowAnswerValidation {
	if (card.kind !== answer.kind)
		return invalid('answer-mismatch', 'The answer does not match the current card.');

	switch (card.kind) {
		case 'agreement': {
			const value = (answer as Extract<MetadataAnswer, { kind: 'agreement' }>).value;
			return valid({ kind: card.kind, answer: { value } });
		}

		case 'single-select': {
			const value = (answer as Extract<MetadataAnswer, { kind: 'single-select' }>).value;
			if (value === null) {
				return card.required
					? invalid('single-required', 'Select one option to continue.')
					: valid({ kind: card.kind, answer: { value: null } });
			}
			const option = card.options.find((candidate) => candidate.value === value);
			if (!option || option.disabled)
				return invalid('single-unavailable', 'Select one of the available options.');
			return valid({ kind: card.kind, answer: { value } });
		}

		case 'multiple-select': {
			const values = (answer as Extract<MetadataAnswer, { kind: 'multiple-select' }>).values;
			if (new Set(values).size !== values.length)
				return invalid('multiple-duplicate', 'Each option can be selected once.');
			if (card.required && values.length === 0)
				return invalid('multiple-required', 'Select at least one option to continue.');
			if (card.maxSelections && values.length > card.maxSelections) {
				return invalid(
					'multiple-limit',
					`Select no more than ${card.maxSelections} options.`,
					card.maxSelections
				);
			}
			const available = new Set(
				card.options.filter((option) => !option.disabled).map((option) => option.value)
			);
			if (values.some((value) => !available.has(value))) {
				return invalid('multiple-unavailable', 'One or more selected options are unavailable.');
			}
			return valid({ kind: card.kind, answer: { values } });
		}

		case 'short-text':
		case 'long-text': {
			const value = normalizeOptionalText(
				(answer as Extract<MetadataAnswer, { kind: 'short-text' | 'long-text' }>).value
			);
			if (card.required && value === null)
				return invalid('text-required', 'Enter a response to continue.');
			if (value !== null && value.length > card.maxLength) {
				return invalid(
					'text-length',
					`Keep your response under ${card.maxLength} characters.`,
					card.maxLength
				);
			}
			return valid({ kind: card.kind, answer: { value } });
		}

		case 'email': {
			const email = normalizeOptionalText(
				(answer as Extract<MetadataAnswer, { kind: 'email' }>).value
			);
			if (card.required && email === null)
				return invalid('email-required', 'Enter an email address to continue.');
			if (email !== null && (email.length > 320 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
				return invalid(
					'email-invalid',
					'Enter a valid email address, for example name@example.com.'
				);
			}
			return valid({ kind: card.kind, answer: { value: email } });
		}

		case 'consent':
			return valid({ kind: card.kind, answer: { value: true } });

		case 'text':
		case 'sign-in':
		case 'cluster-result':
			return valid();
	}
}
