import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Auth } from '$lib/server/auth';
import { createOrganizationAuthorization } from '$lib/server/organization-authorization';
import { listOrganizationAdministrationOptions } from '$lib/server/organization-navigation';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { actions, load as overviewLoad } from './+page.server';
import { load as listLoad } from './conversations/+page.server';

vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsContext: vi.fn()
}));

const organization = {
	id: 'trusted-org',
	slug: 'trusted org',
	name: 'Trusted organization',
	logo: null
};
const row = {
	id: 'conversation',
	slug: 'conversation',
	title: 'Conversation',
	status: 'open' as const,
	updatedAt: new Date('2026-01-01T00:00:00Z')
};
const overview = {
	scope: 'assigned' as const,
	members: null,
	conversations: 0,
	openConversations: 0,
	draftConversations: 0,
	closedConversations: 0,
	currentConversations: []
};
const repository = { getOverview: vi.fn(), listConversations: vi.fn() };
const ambassadors = { listAssignedConversationSummaries: vi.fn() };
const authorization = { has: vi.fn(), listGrantedConversationIds: vi.fn() };
const listOrganizations = vi.fn();
const setActiveOrganization = vi.fn();
const event = (form?: Record<string, string>) => {
	const request = new Request(
		'https://example.test/o/foreign/admin?organizationId=foreign&next=https://foreign.test',
		{
			method: 'POST',
			body: new URLSearchParams(form)
		}
	);
	return {
		request,
		url: new URL(request.url),
		platform: undefined,
		parent: vi.fn().mockResolvedValue({ organization }),
		locals: { auth: { api: { listOrganizations, setActiveOrganization } } }
	};
};
beforeEach(() => {
	vi.resetAllMocks();
	repository.getOverview.mockResolvedValue(overview);
	repository.listConversations.mockResolvedValue([]);
	ambassadors.listAssignedConversationSummaries.mockResolvedValue([]);
	authorization.has.mockResolvedValue(false);
	authorization.listGrantedConversationIds.mockResolvedValue([]);
	listOrganizations.mockResolvedValue([organization]);
	setActiveOrganization.mockResolvedValue({ slug: 'untrusted-result-slug' });
	vi.mocked(createRequestOrganizationsContext).mockReturnValue({
		repository,
		ambassadors,
		authorization
	} as never);
});

describe('discovery page server IO', () => {
	it('overview composes assigned discoveries and serializes only dates', async () => {
		ambassadors.listAssignedConversationSummaries.mockResolvedValue([
			{ ...row, destination: '/restricted' }
		]);
		await expect(overviewLoad(event() as never)).resolves.toEqual({
			summary: {
				...overview,
				conversations: 1,
				openConversations: 1,
				currentConversations: [{ ...row, updatedAt: row.updatedAt.toISOString() }]
			}
		});
		expect(repository.getOverview).toHaveBeenCalledExactlyOnceWith(organization.id);
		expect(ambassadors.listAssignedConversationSummaries).toHaveBeenCalledExactlyOnceWith(
			organization.id
		);
	});
	it('list preserves generic DTO, omits assignment overlap and serializes both lists', async () => {
		const generic = { ...row, description: 'Generic metadata', statementCount: 2 };
		const assigned = {
			...row,
			id: 'assigned',
			destination: '/admin/conversations/assigned/ambassador'
		};
		repository.listConversations.mockResolvedValue([generic]);
		ambassadors.listAssignedConversationSummaries.mockResolvedValue([
			{ ...row, destination: '/overlap' },
			assigned
		]);
		await expect(listLoad(event() as never)).resolves.toEqual({
			conversations: [{ ...generic, updatedAt: row.updatedAt.toISOString() }],
			assignedConversations: [{ ...assigned, updatedAt: row.updatedAt.toISOString() }]
		});
		expect(repository.listConversations).toHaveBeenCalledExactlyOnceWith(organization.id);
		expect(ambassadors.listAssignedConversationSummaries).toHaveBeenCalledExactlyOnceWith(
			organization.id
		);
	});
	it.each(['generic', 'assigned'])(
		'list propagates independent %s authorization failure',
		async (boundary) => {
			const denied = new Error('fixture-denied');
			if (boundary === 'generic') repository.listConversations.mockRejectedValueOnce(denied);
			else ambassadors.listAssignedConversationSummaries.mockRejectedValueOnce(denied);
			await expect(listLoad(event() as never)).rejects.toBe(denied);
		}
	);
});

describe('server-authorized switch options and destinations', () => {
	it.each([
		['workspace', true, false, false, '/admin'],
		['grant', false, true, false, '/admin/conversations'],
		['assignment', false, false, true, '/admin/conversations']
	] as const)(
		'%s option has its canonical server destination',
		async (_kind, workspace, grant, assignment, suffix) => {
			authorization.has.mockResolvedValue(workspace);
			authorization.listGrantedConversationIds.mockResolvedValue(grant ? ['permitted'] : []);
			ambassadors.listAssignedConversationSummaries.mockResolvedValue(assignment ? [row] : []);
			const options = await listOrganizationAdministrationOptions(event() as never);
			expect(options).toEqual([{ ...organization, destination: `/o/trusted%20org${suffix}` }]);
			expect(listOrganizations).toHaveBeenCalledExactlyOnceWith({ headers: expect.any(Headers) });
			if (workspace || grant)
				expect(ambassadors.listAssignedConversationSummaries).not.toHaveBeenCalled();
		}
	);
	it('plain member is excluded and no browser organization becomes an option', async () => {
		await expect(listOrganizationAdministrationOptions(event() as never)).resolves.toEqual([]);
		expect(authorization.has).toHaveBeenCalledExactlyOnceWith(organization.id, {
			workspace: ['read']
		});
	});
	it('sorts eligible membership-backed options by name and drops ineligible ones', async () => {
		listOrganizations.mockResolvedValue([
			{ ...organization, id: 'z', name: 'Zulu' },
			{ ...organization, id: 'a', name: 'Alpha' },
			{ ...organization, id: 'none' }
		]);
		authorization.has.mockImplementation(async (id: string) => id !== 'none');
		expect(
			(await listOrganizationAdministrationOptions(event() as never)).map(({ id }) => id)
		).toEqual(['a', 'z']);
	});
	it('actual central ACL classifies owner, scoped participant, ambassador and plain participant without role expansion', async () => {
		const organizations = ['owner', 'scoped', 'ambassador', 'plain'].map((id) => ({
			...organization,
			id,
			slug: id
		}));
		listOrganizations.mockResolvedValue(organizations);
		const auth = createOrganizationAuthorization(
			{ api: {} } as Auth,
			{ id: 'current-user', isAnonymous: false } as NonNullable<App.Locals['user']>,
			new Headers(),
			'/fixture',
			{
				listConversationGrants: async (id) =>
					id === 'scoped' ? [{ conversationId: 'granted', accessLevel: 'viewer' }] : []
			},
			{ getOrganizationRole: async (id) => (id === 'owner' ? 'owner' : 'participant') }
		);
		ambassadors.listAssignedConversationSummaries.mockImplementation(async (id: string) =>
			id === 'ambassador' ? [row] : []
		);
		vi.mocked(createRequestOrganizationsContext).mockReturnValue({
			authorization: auth,
			ambassadors,
			repository
		} as never);
		const options = await listOrganizationAdministrationOptions(event() as never);
		expect(options.map(({ id }) => id).sort()).toEqual(['ambassador', 'owner', 'scoped']);
		expect(options.find(({ id }) => id === 'owner')?.destination).toBe('/o/owner/admin');
		expect(options.find(({ id }) => id === 'ambassador')?.destination).toBe(
			'/o/ambassador/admin/conversations'
		);
	});
	it.each([true, false])(
		'switch uses selected server destination, not submitted next/destination or API slug (workspace=%s)',
		async (workspace) => {
			authorization.has.mockResolvedValue(workspace);
			ambassadors.listAssignedConversationSummaries.mockResolvedValue([row]);
			await expect(
				actions.switchOrganization(
					event({
						organizationId: organization.id,
						next: 'https://foreign.test',
						destination: '/admin/users'
					}) as never
				)
			).rejects.toMatchObject({
				status: 303,
				location: `/o/trusted%20org/admin${workspace ? '' : '/conversations'}`
			});
			expect(setActiveOrganization).toHaveBeenCalledExactlyOnceWith({
				headers: expect.any(Headers),
				body: { organizationId: organization.id }
			});
		}
	);
	it.each(['foreign-org', organization.id])(
		'rejects forged or ineligible selection %s before setting active organization',
		async (id) => {
			await expect(
				actions.switchOrganization(event({ organizationId: id, next: '/admin' }) as never)
			).rejects.toMatchObject({ status: 403 });
			expect(setActiveOrganization).not.toHaveBeenCalled();
		}
	);
	it.each(['', 'x'.repeat(257)])(
		'invalid selection fails before listing membership options',
		async (id) => {
			await expect(
				actions.switchOrganization(event({ organizationId: id }) as never)
			).rejects.toMatchObject({ status: 400 });
			expect(listOrganizations).not.toHaveBeenCalled();
			expect(setActiveOrganization).not.toHaveBeenCalled();
		}
	);
	it('failed active-organization mutation preserves existing error behavior', async () => {
		authorization.has.mockResolvedValue(true);
		setActiveOrganization.mockResolvedValue(null);
		await expect(
			actions.switchOrganization(event({ organizationId: organization.id }) as never)
		).rejects.toMatchObject({ status: 400 });
	});
});
