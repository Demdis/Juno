import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AmbassadorRepositoryError } from '$lib/server/repositories/ambassadors';
import { load } from './+page.server';

const { getAssignedOverview, getOwnReport, createRepository } = vi.hoisted(() => ({
	getAssignedOverview: vi.fn(),
	getOwnReport: vi.fn(),
	createRepository: vi.fn()
}));
vi.mock('$lib/paraglide/messages', () => ({
	conversation_ambassador_overview_unavailable: () => 'Ambassador overview is unavailable.'
}));
vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestAmbassadorRepository: createRepository
}));

const ownSource = { id: 'own-source', slug: 'own-source', name: 'Own source', status: 'active' };
const metrics = {
	overall: { participants: 30, validVotes: 120, participantStatements: 5 },
	source: { participants: 3, validVotes: 12, participantStatements: 1 }
};
const event = () => ({
	parent: vi.fn().mockResolvedValue({
		organization: { id: 'trusted-org' },
		conversation: { id: 'trusted-conversation' }
	}),
	url: new URL(
		'https://juno.test/o/demo/admin/conversations/discussion/ambassador?source=other&sourceId=other&memberId=other&organizationId=other&channel=forged'
	)
});

beforeEach(() => {
	vi.clearAllMocks();
	createRepository.mockReturnValue({ getAssignedOverview, getOwnReport });
	getOwnReport.mockResolvedValue(null);
	getAssignedOverview.mockResolvedValue({
		source: ownSource,
		metrics,
		assignment: {
			id: 'own-assignment',
			memberId: 'own-member',
			acceptedAt: new Date('2026-01-01T00:00:00.000Z')
		}
	});
});

describe('ambassador overview ownership boundary', () => {
	it('uses request-bound own assignment, ignores spoofed query selectors, and exposes no assignment inventory', async () => {
		const request = event();
		const result = await load(request as unknown as Parameters<typeof load>[0]);
		expect(createRepository).toHaveBeenCalledWith(request);
		expect(getAssignedOverview).toHaveBeenCalledExactlyOnceWith(
			'trusted-org',
			'trusted-conversation'
		);
		expect(getOwnReport).toHaveBeenCalledExactlyOnceWith('trusted-org', 'trusted-conversation');
		expect(result).toEqual({
			source: ownSource,
			metrics,
			acceptedAt: '2026-01-01T00:00:00.000Z',
			ownReport: null
		});
	});

	it.each([403, 404] as const)(
		'does not fall back to other sources when own assignment is unavailable (%s)',
		async (status) => {
			getAssignedOverview.mockRejectedValue(
				new AmbassadorRepositoryError(status, status === 403 ? 'unavailable' : 'not-found')
			);
			await expect(load(event() as unknown as Parameters<typeof load>[0])).rejects.toMatchObject({
				status
			});
			expect(getAssignedOverview).toHaveBeenCalledTimes(1);
		}
	);
});
