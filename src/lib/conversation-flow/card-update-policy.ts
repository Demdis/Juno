export const organizationFlowCardKinds = [
	'agreement',
	'single-select',
	'multiple-select',
	'short-text',
	'long-text',
	'email',
	'consent',
	'text',
	'sign-in',
	'cluster-result',
	'rating'
] as const;

export type OrganizationFlowCardKind = (typeof organizationFlowCardKinds)[number];

export const flowCardPresentationConfigKeys: Record<OrganizationFlowCardKind, readonly string[]> = {
	agreement: ['prompt'],
	'single-select': ['prompt'],
	'multiple-select': ['prompt'],
	'short-text': ['prompt', 'label', 'placeholder', 'hint'],
	'long-text': ['prompt', 'label', 'placeholder', 'hint'],
	email: ['prompt', 'label', 'placeholder'],
	consent: ['helpText'],
	text: ['title', 'body'],
	'sign-in': ['title', 'body'],
	'cluster-result': ['title', 'body'],
	rating: ['prompt', 'lowLabel', 'highLabel', 'ratingType']
};

export type FlowCardUpdateResolution =
	| { status: 'ok'; config: Record<string, unknown> }
	| { status: 'kind-change' }
	| { status: 'locked' };

const isOption = (value: unknown): value is { value: unknown; label: unknown } =>
	typeof value === 'object' && value !== null && 'value' in value && 'label' in value;

const normalize = (value: unknown): unknown => {
	if (Array.isArray(value)) {
		if (value.every(isOption)) {
			return value.map((option) => ({ value: option.value, label: option.label }));
		}
		return value.map(normalize);
	}
	if (value && typeof value === 'object') {
		return Object.fromEntries(
			Object.entries(value as Record<string, unknown>)
				.filter(([, item]) => item !== undefined)
				.sort(([left], [right]) => left.localeCompare(right))
				.map(([key, item]) => [key, normalize(item)])
		);
	}
	return value;
};

const same = (left: unknown, right: unknown) =>
	JSON.stringify(normalize(left)) === JSON.stringify(normalize(right));

const omitKeys = (config: Record<string, unknown>, keys: readonly string[]) =>
	Object.fromEntries(Object.entries(config).filter(([key]) => !keys.includes(key)));

export const isFlowCardConfigFieldLocked = (
	kind: OrganizationFlowCardKind,
	field: string,
	hasAnswers: boolean
) => hasAnswers && !flowCardPresentationConfigKeys[kind].includes(field);

export const resolveOrganizationFlowCardUpdate = (input: {
	currentKind: OrganizationFlowCardKind;
	nextKind: OrganizationFlowCardKind;
	currentConfig: Record<string, unknown>;
	nextConfig: Record<string, unknown>;
	hasAnswers: boolean;
}): FlowCardUpdateResolution => {
	if (input.currentKind !== input.nextKind) return { status: 'kind-change' };
	if (!input.hasAnswers) return { status: 'ok', config: input.nextConfig };

	const presentationKeys = flowCardPresentationConfigKeys[input.currentKind];
	if (
		!same(
			omitKeys(input.currentConfig, presentationKeys),
			omitKeys(input.nextConfig, presentationKeys)
		)
	) {
		return { status: 'locked' };
	}

	const config = { ...input.currentConfig };
	for (const key of presentationKeys) {
		if (input.nextConfig[key] === undefined) delete config[key];
		else config[key] = input.nextConfig[key];
	}
	return { status: 'ok', config };
};
