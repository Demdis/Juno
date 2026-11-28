import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Statements from './+page.svelte';
import type { PageData } from './$types';
import * as m from '$lib/paraglide/messages';

vi.mock('$app/paths', () => ({ base: '', assets: '', resolve: (path: string) => path }));

const data = (canCreateStatements: boolean, canModerate: boolean) =>
	({
		organization: { id: 'org-one', name: 'Example', slug: 'example', logo: null },
		membership: { id: 'member-one', role: 'owner' },
		currentUser: {
			id: 'user-one',
			name: 'Reviewer',
			email: 'fixture@example.test',
			image: null,
			avatarSeed: null
		},
		availableOrganizations: [
			{
				id: 'org-one',
				name: 'Example',
				slug: 'example',
				logo: null,
				destination: '/o/example/admin'
			}
		],
		isPlatformAdministrator: false,
		permissions: {
			canReadWorkspace: true,
			canManageMembers: false,
			canUpdateOrganization: false,
			canCreateConversation: false,
			canUpdateConversation: false,
			canManageFlow: false,
			canModerate,
			canReadReports: true,
			canReadSources: true,
			canEditSources: false
		},
		conversation: {
			id: 'conversation-one',
			slug: 'discussion',
			title: 'Discussion',
			description: null,
			coverImage: null,
			status: 'open',
			accessMode: 'public_listed',
			authenticationRequired: false,
			participantStatementsEnabled: true,
			pendingStatementsVisible: false,
			butterflyEnabled: false,
			votingButtons: null,
			defaultLanguage: 'en',
			additionalLanguages: [],
			initialVoteTarget: 8,
			createdAt: '2026-01-01T00:00:00.000Z',
			updatedAt: '2026-01-01T00:00:00.000Z',
			statementCount: 0,
			pendingStatementCount: 0,
			rejectedStatementCount: 0,
			voteCount: 0,
			participantCount: 0,
			votingContent: {},
			reportContent: {}
		},
		conversationPermissions: {
			canUpdate: false,
			canPublish: false,
			canManageFlow: false,
			canModerate,
			canReadStatements: true,
			canCreateStatements,
			canReadReport: true,
			canEditReport: false,
			canManageAccess: false,
			canReadParticipantData: false,
			canManageAmbassadorAssignments: false,
			canReadAll: true,
			canViewAmbassadorOverview: false
		},
		ambassadorSource: null,
		statements: []
	}) satisfies PageData;

describe('statement Add link permission', () => {
	it('shows the existing Add link for an authorized owner', async () => {
		await render(Statements, {
			params: { organizationSlug: 'example', conversationSlug: 'discussion' },
			form: null,
			data: data(true, true)
		});
		await expect
			.element(page.getByRole('link', { name: m.organization_admin_add_statement_action() }))
			.toHaveAttribute('href', '/o/example/admin/conversations/discussion/statements/new');
	});
	it.each([false, true])(
		'hides Add when create is false even with moderation=%s',
		async (moderate) => {
			await render(Statements, {
				params: { organizationSlug: 'example', conversationSlug: 'discussion' },
				form: null,
				data: data(false, moderate)
			});
			await expect
				.element(page.getByRole('link', { name: m.organization_admin_add_statement_action() }))
				.not.toBeInTheDocument();
			await expect.element(page.getByRole('button', { name: /.+/ }).first()).toBeVisible();
			await expect.element(page.getByRole('table')).toBeVisible();
		}
	);
});
