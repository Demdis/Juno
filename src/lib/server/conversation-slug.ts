export const conversationSlugFromTitle = (title: string) =>
	title
		.toLowerCase()
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-/, '')
		.slice(0, 64)
		.replace(/-$/, '');
