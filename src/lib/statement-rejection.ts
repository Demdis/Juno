export const predefinedStatementRejections = [
	{
		type: 'hate_speech',
		label: 'Hate speech',
		value: 'Nenávistný, urážlivý či hanobiaci prejav.'
	},
	{
		type: 'vulgar',
		label: 'Vulgar language',
		value: 'Obsahuje vulgarizmy.'
	},
	{
		type: 'oppressive_ideology',
		label: 'Oppressive ideology',
		value:
			'Podporuje alebo propaguje ideológiu, ktorá smeruje k potláčaniu základných práv a slobôd.'
	},
	{
		type: 'dignity_attack',
		label: 'Attack on dignity',
		value: 'Útočí na občiansku česť a ľudskú dôstojnosť konkrétnej osoby alebo skupiny osôb.'
	},
	{
		type: 'question',
		label: 'Question',
		value: 'Je otázka.'
	},
	{
		type: 'duplicate',
		label: 'Duplicate',
		value: 'Je duplicitný vo veci so skorším názorom.'
	},
	{
		type: 'not_yes_no',
		label: 'Not yes or no',
		value: 'Nie je formulovaný tak, aby naň bolo možné jednoznačne odpovedať „áno“ alebo „nie“.'
	},
	{
		type: 'off_topic',
		label: 'Off topic',
		value: 'Nie je k veci, o ktorej sa diskutuje, alebo zásadným spôsobom odbáča od témy diskusie.'
	},
	{
		type: 'not_original',
		label: 'Not original',
		value:
			'Nie je originálnou perspektívou, skúsenosťou, názorom či návrhom na riešenie, ktorý v diskusii ešte nefiguruje.'
	},
	{
		type: 'unclear',
		label: 'Unclear or too long',
		value: 'Nie je zreteľný, zrozumiteľný a vecný (maximálne 140 znakov).'
	}
] as const;

export const statementRejectionTypes = [
	...predefinedStatementRejections.map((reason) => reason.type),
	'other'
] as const;

export type StatementRejectionType = (typeof statementRejectionTypes)[number];

export const isStatementRejectionType = (value: string): value is StatementRejectionType =>
	statementRejectionTypes.includes(value as StatementRejectionType);

export const statementRejectionTypeLabel = (type: string | null | undefined) => {
	if (!type || type === 'other') return 'Other';
	return predefinedStatementRejections.find((reason) => reason.type === type)?.label ?? type;
};

export const resolveStatementRejection = (type: string, customValue: string) => {
	if (type === 'other') {
		const value = customValue.trim();
		if (!value || value.length > 2_000) return undefined;
		return { type: 'other' as const, value };
	}

	const predefined = predefinedStatementRejections.find((reason) => reason.type === type);
	if (!predefined) return undefined;
	return { type: predefined.type, value: predefined.value };
};
