export const conversationReportPath = (
	organizationSlug: string,
	conversationSlug: string,
	locator: string
) =>
	`/o/${encodeURIComponent(organizationSlug)}/c/${encodeURIComponent(conversationSlug)}/reports/${encodeURIComponent(locator)}`;

export const redactConversationReportLocatorPath = (value: string) =>
	value.replace(
		/(\/reports\/)[0-9a-f]{8}-[0-9a-f]{4}-[4][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/gi,
		'$1[locator]'
	);
