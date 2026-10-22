import type { PageData as OverviewData } from './$types';
import type { PageData as ListData } from './conversations/$types';

export const organization = {
	id: 'org-discovery',
	slug: 'example',
	name: 'Example workspace',
	logo: null
};
export const commonData = (owner = false) => ({
	organization,
	membership: { id: 'member-discovery', role: owner ? 'owner' : 'participant' },
	currentUser: {
		id: 'fixture-user',
		name: 'Fixture user',
		email: 'fixture@example.test',
		image: null,
		avatarSeed: null
	},
	availableOrganizations: [
		{ ...organization, destination: `/o/example/admin${owner ? '' : '/conversations'}` }
	],
	isPlatformAdministrator: false,
	permissions: {
		canReadWorkspace: owner,
		canManageMembers: owner,
		canUpdateOrganization: owner,
		canCreateConversation: owner,
		canUpdateConversation: owner,
		canManageFlow: owner,
		canModerate: owner,
		canReadReports: owner,
		canReadSources: owner,
		canEditSources: owner
	}
});
export const current = {
	id: 'assigned',
	slug: 'assigned-discussion',
	title: 'Assigned discussion',
	status: 'open' as const,
	updatedAt: '2026-01-01T00:00:00.000Z'
};
export const overviewData = (owner = false): OverviewData => ({
	...commonData(owner),
	summary: {
		scope: owner ? 'organization' : 'assigned',
		members: owner ? 7 : null,
		conversations: 1,
		openConversations: 1,
		draftConversations: 0,
		closedConversations: 0,
		currentConversations: [current]
	}
});
export const assigned = {
	...current,
	destination: '/admin/conversations/assigned-discussion/ambassador' as const
};
export const generic: ListData['conversations'][number] = {
	...current,
	id: 'generic',
	slug: 'generic-discussion',
	title: 'Generic discussion',
	status: 'draft',
	description: 'Generic visible description',
	accessMode: 'public_listed',
	defaultLanguage: 'en',
	additionalLanguages: [],
	statementCount: 3,
	pendingStatementCount: 1,
	voteCount: 4
};
export const listData = (owner = false): ListData => ({
	...commonData(owner),
	conversations: [],
	assignedConversations: [assigned]
});
