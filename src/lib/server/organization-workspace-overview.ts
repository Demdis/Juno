import type { createOrganizationsRepository } from './repositories/organizations';

type OrganizationOverview = Awaited<
	ReturnType<ReturnType<typeof createOrganizationsRepository>['getOverview']>
>;
type ConversationSummary = OrganizationOverview['currentConversations'][number];

type WorkspaceOverviewRepositories = {
	repository: {
		getOverview(organizationId: string): Promise<OrganizationOverview>;
		listConversations(organizationId: string): Promise<readonly ConversationSummary[]>;
	};
	ambassadors: {
		listAssignedConversationSummaries(
			organizationId: string
		): Promise<readonly ConversationSummary[]>;
	};
};

/** Compose discovery metadata, not conversation-detail permissions or organization-wide totals. */
export async function getOrganizationWorkspaceOverview(
	{ repository, ambassadors }: WorkspaceOverviewRepositories,
	organizationId: string
): Promise<OrganizationOverview> {
	// This request-bound repository authorizes the base read; parent layout data is not proof.
	const base = await repository.getOverview(organizationId);
	if (base.scope === 'organization') return base;

	// Use exactly the same independently authorized discovery boundaries as the conversation list.
	const [conversations, assignments] = await Promise.all([
		repository.listConversations(organizationId),
		ambassadors.listAssignedConversationSummaries(organizationId)
	]);
	const visible = new Map<string, ConversationSummary>();
	for (const conversation of [...conversations, ...assignments]) {
		if (visible.has(conversation.id)) continue;
		// Explicit projection: never forward full list rows, source details, or member identities.
		const { id, slug, title, status, updatedAt } = conversation;
		visible.set(id, { id, slug, title, status, updatedAt });
	}
	const summaries = [...visible.values()];
	return {
		scope: base.scope,
		members: base.members,
		conversations: summaries.length,
		draftConversations: summaries.filter(({ status }) => status === 'draft').length,
		openConversations: summaries.filter(({ status }) => status === 'open').length,
		closedConversations: summaries.filter(({ status }) => status === 'closed').length,
		currentConversations: summaries
			.filter(({ status }) => status === 'open' || status === 'draft')
			.sort(
				(a, b) =>
					b.updatedAt.getTime() - a.updatedAt.getTime() || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
			)
			.slice(0, 8)
	};
}
