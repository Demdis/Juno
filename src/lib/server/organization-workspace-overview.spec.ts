import { describe, expect, it, vi } from 'vitest';
import { getOrganizationWorkspaceOverview } from './organization-workspace-overview';

type Overview = Awaited<ReturnType<typeof getOrganizationWorkspaceOverview>>;
type Summary = Overview['currentConversations'][number];
const organizationId = 'trusted-org';
const conversation = (id: string, status: Summary['status'] = 'open', time = 1): Summary => ({
	id,
	slug: id,
	title: `Conversation ${id}`,
	status,
	updatedAt: new Date(time)
});
const base: Overview = {
	scope: 'assigned',
	members: null,
	conversations: 0,
	draftConversations: 0,
	openConversations: 0,
	closedConversations: 0,
	currentConversations: []
};
const setup = (conversations: Summary[] = [], assignments: Summary[] = [], overview = base) => ({
	repository: {
		getOverview: vi.fn().mockResolvedValue(overview),
		listConversations: vi.fn().mockResolvedValue(conversations)
	},
	ambassadors: { listAssignedConversationSummaries: vi.fn().mockResolvedValue(assignments) }
});

describe('workspace discovery count/list composition', () => {
	it('organization-wide scope returns base identity unchanged without extra reads', async () => {
		const overview: Overview = { ...base, scope: 'organization', members: 9, conversations: 11 };
		const context = setup([], [conversation('ignored')], overview);
		expect(await getOrganizationWorkspaceOverview(context, organizationId)).toBe(overview);
		expect(context.repository.listConversations).not.toHaveBeenCalled();
		expect(context.ambassadors.listAssignedConversationSummaries).not.toHaveBeenCalled();
	});
	it('ambassador-only discovery fixes zero-overview/one-list disagreement', async () => {
		const context = setup([], [conversation('assigned')]);
		await expect(getOrganizationWorkspaceOverview(context, organizationId)).resolves.toEqual({
			...base,
			conversations: 1,
			openConversations: 1,
			currentConversations: [conversation('assigned')]
		});
		expect(context.repository.listConversations).toHaveBeenCalledExactlyOnceWith(organizationId);
		expect(context.ambassadors.listAssignedConversationSummaries).toHaveBeenCalledExactlyOnceWith(
			organizationId
		);
	});
	it('grant/assignment overlap counts once and prefers the generic row', async () => {
		const generic = conversation('overlap');
		const context = setup([generic], [{ ...generic, title: 'Assignment title', status: 'draft' }]);
		await expect(getOrganizationWorkspaceOverview(context, organizationId)).resolves.toMatchObject({
			conversations: 1,
			openConversations: 1,
			draftConversations: 0,
			currentConversations: [generic]
		});
	});
	it('drops private fields and destinations from both rich input rows', async () => {
		const generic = {
			...conversation('generic'),
			participantCount: 99,
			identities: ['private'],
			destination: '/private'
		};
		const assigned = {
			...conversation('assigned'),
			sourceId: 'private-source',
			metrics: { total: 42 },
			destination: '/restricted'
		};
		const result = await getOrganizationWorkspaceOverview(
			setup([generic], [assigned]),
			organizationId
		);
		for (const row of result.currentConversations)
			expect(Object.keys(row).sort()).toEqual(['id', 'slug', 'status', 'title', 'updatedAt']);
		expect(result.members).toBeNull();
		expect(JSON.stringify(result)).not.toMatch(
			/private|metrics|identities|destination|participantCount/
		);
	});
	it('counts every discovered status but only draft/open are current', async () => {
		const rows = [
			conversation('draft', 'draft'),
			conversation('open'),
			conversation('closed', 'closed'),
			conversation('archived', 'archived')
		];
		await expect(
			getOrganizationWorkspaceOverview(setup(rows.slice(0, 2), rows.slice(2)), organizationId)
		).resolves.toMatchObject({
			conversations: 4,
			draftConversations: 1,
			openConversations: 1,
			closedConversations: 1,
			currentConversations: [rows[0], rows[1]]
		});
	});
	it('sorts date descending then id ascending and caps current cards at eight', async () => {
		const rows = Array.from({ length: 12 }, (_, i) =>
			conversation(String(i).padStart(2, '0'), 'open', i < 3 ? 5 : 10)
		);
		const result = await getOrganizationWorkspaceOverview(
			setup(rows.slice().reverse()),
			organizationId
		);
		expect(result.conversations).toBe(12);
		expect(result.currentConversations.map(({ id }) => id)).toEqual([
			'03',
			'04',
			'05',
			'06',
			'07',
			'08',
			'09',
			'10'
		]);
		expect(rows[0].id).toBe('00');
	});
	it('zero discovery and revocation do not retain stale base totals', async () => {
		const context = setup([], [], {
			...base,
			conversations: 100,
			openConversations: 100,
			currentConversations: [conversation('stale')]
		});
		await expect(getOrganizationWorkspaceOverview(context, organizationId)).resolves.toEqual(base);
	});
	it('does not start either discovery read until base authorization succeeds', async () => {
		let release!: (value: Overview) => void;
		const authorization = new Promise<Overview>((resolve) => {
			release = resolve;
		});
		const context = setup();
		context.repository.getOverview.mockReturnValueOnce(authorization);
		const pending = getOrganizationWorkspaceOverview(context, organizationId);
		expect(context.repository.listConversations).not.toHaveBeenCalled();
		expect(context.ambassadors.listAssignedConversationSummaries).not.toHaveBeenCalled();
		release(base);
		await pending;
		expect(context.repository.getOverview).toHaveBeenCalledExactlyOnceWith(organizationId);
		expect(context.repository.listConversations).toHaveBeenCalledTimes(1);
	});
	it('base rejection prevents both independent discovery calls', async () => {
		const context = setup();
		const denial = new Error('fixture-denial');
		context.repository.getOverview.mockRejectedValueOnce(denial);
		await expect(getOrganizationWorkspaceOverview(context, organizationId)).rejects.toBe(denial);
		expect(context.repository.listConversations).not.toHaveBeenCalled();
		expect(context.ambassadors.listAssignedConversationSummaries).not.toHaveBeenCalled();
	});
	it.each(['generic', 'assigned'])(
		'propagates %s boundary failure instead of partial totals',
		async (boundary) => {
			const context = setup();
			const denial = new Error('fixture-denial');
			if (boundary === 'generic')
				context.repository.listConversations.mockRejectedValueOnce(denial);
			else context.ambassadors.listAssignedConversationSummaries.mockRejectedValueOnce(denial);
			await expect(getOrganizationWorkspaceOverview(context, organizationId)).rejects.toBe(denial);
		}
	);
	it('preserves only the member count authorized by the base repository', async () => {
		const result = await getOrganizationWorkspaceOverview(
			setup([], [], { ...base, members: 7 }),
			organizationId
		);
		expect(result.members).toBe(7);
		expect(result.scope).toBe('assigned');
	});
});
