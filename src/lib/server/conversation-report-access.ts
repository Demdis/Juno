import type { ConversationReportVisibility } from '$lib/server/db/organization/conversation-reports.schema';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';

export const canViewConversationReport = async (
	visibility: ConversationReportVisibility,
	authorization: Pick<OrganizationAuthorization, 'hasConversationPermission'>,
	organizationId: string,
	conversationId: string
) =>
	visibility === 'public' ||
	authorization.hasConversationPermission(organizationId, conversationId, { report: ['read'] });
