import { render } from 'svelte/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { getLocale, locales, overwriteGetLocale } from '$lib/paraglide/runtime';
import { statementRejectionTypes } from '$lib/statement-rejection';
import List from './+page.svelte';
import type { PageData } from './$types';

vi.mock('./moderation.remote', () => ({ moderateStatement: vi.fn() }));

const catalog = (locale: string) =>
	JSON.parse(
		readFileSync(`messages/conversation/admin-moderation/${locale}.json`, 'utf8')
	) as Record<string, string>;

const list = (rejectionType: string | null, rejectionComment: string | null) =>
	render(List, {
		props: {
			params: { organizationSlug: 'acme', conversationSlug: 'public-life' },
			form: null,
			data: {
				organization: { id: 'org-acme', name: 'Acme', slug: 'acme', logo: null },
				membership: { id: 'member-one', role: 'viewer' },
				currentUser: {
					id: 'user-one',
					name: 'Read-only reviewer',
					email: 'reviewer@example.test',
					image: null,
					avatarSeed: null
				},
				availableOrganizations: [
					{ id: 'org-acme', name: 'Acme', slug: 'acme', logo: null, destination: '/o/acme/admin' }
				],
				isPlatformAdministrator: false,
				permissions: {
					canReadWorkspace: true,
					canManageMembers: false,
					canUpdateOrganization: false,
					canCreateConversation: false,
					canUpdateConversation: false,
					canManageFlow: false,
					canModerate: false,
					canReadReports: true,
					canReadSources: true,
					canEditSources: false
				},
				conversation: {
					id: 'conversation-one',
					slug: 'public-life',
					title: 'Authored conversation',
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
					statementCount: 1,
					pendingStatementCount: 0,
					rejectedStatementCount: 1,
					voteCount: 0,
					participantCount: 0,
					votingContent: {},
					reportContent: {}
				},
				conversationPermissions: {
					canUpdate: false,
					canPublish: false,
					canManageFlow: false,
					canModerate: false,
					canReadStatements: true,
					canCreateStatements: false,
					canReadReport: true,
					canEditReport: false,
					canManageAccess: false,
					canReadParticipantData: true,
					canManageAmbassadorAssignments: false,
					canReadAll: true,
					canViewAmbassadorOverview: false
				},
				ambassadorSource: null,
				statements: [
					{
						id: 'one',
						number: 1,
						body: 'Authored OTHER opinion <body> stays English.',
						authorName: null,
						status: 'rejected',
						position: null,
						createdAt: '2026-01-01T00:00:00.000Z',
						moderation: null,
						rejectionType,
						rejectionComment
					}
				]
			} satisfies PageData
		}
	}).body;

const comments = (body: string) =>
	[
		...body.matchAll(
			/<span class="mt-1 block text-xs font-normal text-destructive no-underline">([\s\S]*?)<\/span>/g
		)
	].map((match) => match[1].replace(/<!--[^]*?-->/g, '').trim());

const originalGetLocale = getLocale;
afterEach(() => overwriteGetLocale(originalGetLocale));

describe('statement list stored rejection reason localization', () => {
	it.each(locales)('renders every known code with existing %s moderation messages', (locale) => {
		overwriteGetLocale(() => locale);
		const messages = catalog(locale);
		for (const type of statementRejectionTypes) {
			const key =
				type === 'other'
					? 'conversation_admin_moderation_other'
					: `conversation_admin_moderation_reason_${type}`;
			expect(messages[key]).toBeTruthy();
			const body = list(type, 'Authored OTHER <comment> stays English.');
			expect(comments(body)).toEqual([
				`${messages[key]}: Authored OTHER &lt;comment> stays English.`
			]);
			expect(body).toContain('Authored OTHER opinion &lt;body> stays English.');
		}
	});

	it.each(locales)('preserves a literal authored OTHER comment in %s', (locale) => {
		overwriteGetLocale(() => locale);
		expect(comments(list('other', 'OTHER'))).toEqual([
			`${catalog(locale).conversation_admin_moderation_other}: OTHER`
		]);
	});

	it('keeps unknown legacy codes verbatim and HTML-escaped, not relabeled as Other', () => {
		overwriteGetLocale(() => 'sk');
		expect(comments(list('legacy_<reason>', 'Authored <comment>'))).toEqual([
			'legacy_&lt;reason>: Authored &lt;comment>'
		]);
	});

	it.each(locales)('retains the translated no-type comment wrapper in %s', async (locale) => {
		overwriteGetLocale(() => locale);
		const m = await import('$lib/paraglide/messages');
		expect(comments(list(null, 'OTHER'))).toEqual([
			m.organization_admin_rejection_comment({ comment: 'OTHER' })
		]);
	});

	it('does not add a reason or comment when no authored comment exists', () => {
		expect(comments(list('other', null))).toEqual([]);
	});
});
