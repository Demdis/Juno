import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { createConversationExploratoryAnalysesRepository } from './conversation-exploratory-analyses';

const output = vi.hoisted(() => ({ create: vi.fn(), read: vi.fn() }));
vi.mock('./analysis-card-output', () => ({ createAnalysisCardOutputRepository: output.create }));
beforeEach(() => {
	vi.resetAllMocks();
	output.create.mockReturnValue({ read: output.read });
	output.read.mockResolvedValue({
		status: 'available',
		resultId: 'frozen-result',
		outputs: [],
		unavailableCardIds: []
	});
});
const setup = (run: unknown, allowed = true) => {
	const query = {
		from: vi.fn().mockReturnThis(),
		leftJoin: vi.fn().mockReturnThis(),
		where: vi.fn().mockReturnThis(),
		limit: vi.fn().mockResolvedValue(run ? [run] : [])
	};
	const database = { select: vi.fn(() => query) } as unknown as OrganizationDb;
	const authorization = {
		requireConversationPermission: allowed
			? vi.fn().mockResolvedValue(undefined)
			: vi.fn().mockRejectedValue(new Error('denied'))
	} as unknown as OrganizationAuthorization;
	return {
		database,
		authorization,
		repository: createConversationExploratoryAnalysesRepository(database, authorization)
	};
};

describe('authorized exploratory card-output reader', () => {
	it('binds selected presentation IDs to the authorized run result, never another cohort', async () => {
		const { database, repository, authorization } = setup({
			id: 'run-a',
			configuration: {},
			status: 'succeeded',
			resultId: 'frozen-result'
		});
		await repository.readCardOutputs('org-a', 'conversation-a', 'run-a', ['card-a']);
		expect(authorization.requireConversationPermission).toHaveBeenCalledWith(
			'org-a',
			'conversation-a',
			{ report: ['read'] }
		);
		expect(output.create).toHaveBeenCalledWith(database, {
			organizationId: 'org-a',
			conversationId: 'conversation-a',
			resultId: 'frozen-result'
		});
		expect(output.read).toHaveBeenCalledWith(['card-a']);
	});
	it('rejects missing or cross-conversation runs before output lookup', async () => {
		const { repository } = setup(null);
		await expect(
			repository.readCardOutputs('org-a', 'conversation-b', 'run-a', ['card-a'])
		).rejects.toMatchObject({ status: 404 });
		expect(output.create).not.toHaveBeenCalled();
	});
	it('does not substitute canonical/live data for unfinished runs', async () => {
		const { repository } = setup({
			id: 'run-a',
			configuration: {},
			status: 'processing',
			resultId: null
		});
		await expect(
			repository.readCardOutputs('org-a', 'conversation-a', 'run-a', ['card-a'])
		).resolves.toBeNull();
		expect(output.create).not.toHaveBeenCalled();
	});
	it('authorizes before reading the run or aggregate', async () => {
		const { database, repository } = setup(null, false);
		await expect(
			repository.readCardOutputs('org-a', 'conversation-a', 'run-a', ['card-a'])
		).rejects.toThrow('denied');
		expect(database.select).not.toHaveBeenCalled();
		expect(output.create).not.toHaveBeenCalled();
	});
});
