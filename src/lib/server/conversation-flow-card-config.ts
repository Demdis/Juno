import {
	organizationFlowCardKinds,
	type OrganizationFlowCardKind
} from '$lib/conversation-flow/card-update-policy';
import { conversationCardSchema } from '$lib/conversation-voting/schemas';
import * as m from '$lib/paraglide/messages';

export { organizationFlowCardKinds, type OrganizationFlowCardKind };

const text = (formData: FormData, name: string) => String(formData.get(name) ?? '').trim();
const optionalText = (formData: FormData, name: string) => text(formData, name) || undefined;
const positiveInteger = (formData: FormData, name: string, fallback: number) => {
	const value = Number(formData.get(name));
	return Number.isInteger(value) && value > 0 ? value : fallback;
};
const integer = (formData: FormData, name: string, fallback: number) => {
	const value = Number(formData.get(name));
	return Number.isInteger(value) ? value : fallback;
};
const uniqueOptionValue = (candidate: string, usedValues: Set<string>) => {
	let value = candidate.slice(0, 200);
	let suffixNumber = 2;
	while (usedValues.has(value)) {
		const suffix = `-${suffixNumber++}`;
		value = `${candidate.slice(0, 200 - suffix.length)}${suffix}`;
	}
	usedValues.add(value);
	return value;
};
const otherOption = (formData: FormData) =>
	formData.get('otherEnabled') === 'on'
		? {
				label: text(formData, 'otherLabel'),
				placeholder: optionalText(formData, 'otherPlaceholder'),
				maxLength: positiveInteger(formData, 'otherMaxLength', 500)
			}
		: undefined;
const options = (formData: FormData) => {
	const usedValues = new Set<string>();
	return text(formData, 'options')
		.split(/\r?\n/)
		.map((line) => line.trim())
		.filter(Boolean)
		.map((line, index) => {
			const [rawValue, ...labelParts] = line.split('|');
			const label = (labelParts.length ? labelParts.join('|') : rawValue).trim();
			const candidate = labelParts.length
				? rawValue.trim()
				: `option-${index + 1}-${label
						.toLowerCase()
						.replace(/[^a-z0-9]+/g, '-')
						.replace(/^-|-$/g, '')}`;
			return { value: uniqueOptionValue(candidate, usedValues), label };
		});
};

export const parseOrganizationFlowCard = (formData: FormData) => {
	const kind = text(formData, 'kind') as OrganizationFlowCardKind;
	if (!organizationFlowCardKinds.includes(kind)) {
		return { success: false as const, message: m.conversation_admin_flow_supported_type_error() };
	}

	const required = formData.get('required') === 'on';
	const configByKind: Record<OrganizationFlowCardKind, Record<string, unknown>> = {
		agreement: {
			prompt: text(formData, 'prompt')
		},
		'single-select': {
			prompt: text(formData, 'prompt'),
			options: options(formData),
			other: otherOption(formData),
			required
		},
		'multiple-select': {
			prompt: text(formData, 'prompt'),
			options: options(formData),
			other: otherOption(formData),
			required,
			maxSelections: positiveInteger(formData, 'maxSelections', 1)
		},
		'short-text': {
			prompt: text(formData, 'prompt'),
			label: text(formData, 'label'),
			placeholder: optionalText(formData, 'placeholder'),
			hint: optionalText(formData, 'hint'),
			maxLength: positiveInteger(formData, 'maxLength', 500),
			required
		},
		'long-text': {
			prompt: text(formData, 'prompt'),
			label: text(formData, 'label'),
			placeholder: optionalText(formData, 'placeholder'),
			hint: optionalText(formData, 'hint'),
			maxLength: positiveInteger(formData, 'maxLength', 2_000),
			required
		},
		email: {
			prompt: text(formData, 'prompt'),
			label: optionalText(formData, 'label'),
			placeholder: optionalText(formData, 'placeholder'),
			required
		},
		consent: {
			prompt: text(formData, 'prompt'),
			description: text(formData, 'description'),
			consentLabel: text(formData, 'consentLabel'),
			helpText: optionalText(formData, 'helpText')
		},
		text: {
			title: text(formData, 'title'),
			body: text(formData, 'body')
		},
		'sign-in': {
			title: text(formData, 'title'),
			body: text(formData, 'body')
		},
		'cluster-result': {
			title: text(formData, 'title'),
			body: optionalText(formData, 'body')
		},
		rating: {
			prompt: text(formData, 'prompt'),
			ratingType: 'stars',
			min: integer(formData, 'min', 0),
			max: integer(formData, 'max', 5),
			lowLabel: optionalText(formData, 'lowLabel'),
			highLabel: optionalText(formData, 'highLabel'),
			required
		}
	};
	const candidate = { kind, cardInstanceId: 'admin-preview', ...configByKind[kind] };
	const parsed = conversationCardSchema.safeParse(candidate);
	if (!parsed.success || parsed.data.kind === 'statement') {
		return {
			success: false as const,
			message: parsed.success
				? m.conversation_admin_flow_statement_cards_separate_error()
				: m.conversation_admin_flow_check_configuration_error()
		};
	}
	const { kind: parsedKind } = parsed.data;
	const config = Object.fromEntries(
		Object.entries(parsed.data).filter(([key]) => key !== 'kind' && key !== 'cardInstanceId')
	);

	return { success: true as const, kind: parsedKind, config };
};
