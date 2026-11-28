import { render } from 'svelte/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { getLocale, locales, overwriteGetLocale } from '$lib/paraglide/runtime';
import { statementRejectionTypes } from '$lib/statement-rejection';
import Detail from './+page.svelte';
import type { PageData } from './$types';

// Rendering a rejected, read-only statement must not need a remote command or a database.
vi.mock('../moderation.remote', () => ({ moderateStatement: vi.fn() }));

const catalog = (locale: string) =>
	JSON.parse(
		readFileSync(`messages/conversation/admin-moderation/${locale}.json`, 'utf8')
	) as Record<string, string>;

const detail = (rejectionType: string, rejectionComment: string) =>
	render(Detail, {
		props: {
			params: { organizationSlug: 'acme', conversationSlug: 'public-life', statementId: 'one' },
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
					canReadParticipantData: false,
					canManageAmbassadorAssignments: false,
					canReadAll: true,
					canViewAmbassadorOverview: false
				},
				ambassadorSource: null,
				statement: {
					id: 'one',
					number: 1,
					body: 'Round3 authored opinion must stay English.',
					originalLanguage: 'en',
					participantId: null,
					authorName: null,
					authorAvatarUrl: null,
					moderatedByUserId: 'moderator-one',
					translations: [],
					status: 'rejected',
					createdAt: '2026-01-01T00:00:00.000Z',
					updatedAt: '2026-01-01T00:00:00.000Z',
					moderatedAt: '2026-01-01T00:00:00.000Z',
					moderator: { name: 'Moderator', email: 'moderator@example.test', image: null },
					author: null,
					moderation: null,
					position: null,
					votes: { total: 0, agree: 0, disagree: 0, skip: 0 },
					rejectionType,
					rejectionComment
				}
			} satisfies PageData
		}
	}).body;

const reasonEntries = (body: string) =>
	[...body.matchAll(/<dd class="mt-1 (?:text-xs font-medium|leading-5)">([\s\S]*?)<\/dd>/g)].map(
		(match) => match[1]
	);

const originalGetLocale = getLocale;
afterEach(() => overwriteGetLocale(originalGetLocale));

describe('statement detail stored rejection reason localization', () => {
	it.each(locales)('renders every known code with existing %s moderation messages', (locale) => {
		overwriteGetLocale(() => locale);
		const messages = catalog(locale);
		for (const type of statementRejectionTypes) {
			const key =
				type === 'other'
					? 'conversation_admin_moderation_other'
					: `conversation_admin_moderation_reason_${type}`;
			expect(messages[key]).toBeTruthy();
			const body = detail(type, 'Round3 authored custom denial reason stays English.');
			const entries = reasonEntries(body);
			expect(entries).toEqual([
				messages[key],
				'Round3 authored custom denial reason stays English.'
			]);
			expect(entries[0]).not.toBe(type);
			expect(body).toContain('Round3 authored opinion must stay English.');
		}
	});

	it.each(['en', 'sk'] as const)('preserves a literal authored OTHER comment in %s', (locale) => {
		overwriteGetLocale(() => locale);
		expect(reasonEntries(detail('other', 'OTHER'))).toEqual([
			catalog(locale).conversation_admin_moderation_other,
			'OTHER'
		]);
	});

	it('keeps unknown legacy codes verbatim and HTML-escaped, not relabeled as Other', () => {
		overwriteGetLocale(() => 'sk');
		expect(reasonEntries(detail('legacy_<reason>', 'Authored <comment>'))).toEqual([
			'legacy_&lt;reason>',
			'Authored &lt;comment>'
		]);
	});

	it('has matching message keys and placeholders across all configured locales', () => {
		const base = catalog('en');
		for (const locale of locales) {
			const translated = catalog(locale);
			expect(Object.keys(translated).sort()).toEqual(Object.keys(base).sort());
			for (const key of Object.keys(base)) {
				expect(translated[key].match(/\{[^}]+\}/g) ?? []).toEqual(
					base[key].match(/\{[^}]+\}/g) ?? []
				);
			}
		}
	});
});
