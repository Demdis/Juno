export const ambassadorInvitationPath = (
	organizationSlug: string,
	conversationSlug: string,
	token: string
) =>
	`/o/${encodeURIComponent(organizationSlug)}/c/${encodeURIComponent(conversationSlug)}/ambassador-invite/${encodeURIComponent(token)}`;

export const ambassadorOverviewPath = (organizationSlug: string, conversationSlug: string) =>
	`/o/${encodeURIComponent(organizationSlug)}/admin/conversations/${encodeURIComponent(conversationSlug)}/ambassador`;

export const isAmbassadorInvitationToken = (value: string) => /^[0-9a-f]{64}$/.test(value);

export const redactAmbassadorInvitationPath = (value: string) =>
	value.replace(/(\/ambassador-invite\/)[0-9a-f]{64}/gi, '$1[token]');
