import { ConversationEmbedError } from '$lib/server/repositories/conversation-embeds';
import { error } from '@sveltejs/kit';
import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { describe, expect, it, vi } from 'vitest';
import { actions } from './+page.server';

vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsContext: vi.fn()
}));

const event = (values: Record<string, string>) => {
	const form = new FormData();
	for (const [key, value] of Object.entries(values)) form.set(key, value);
	return {
		params: { organizationSlug: 'acme', conversationSlug: 'public-life' },
		request: new Request(
			'https://juno.test/o/acme/admin/conversations/public-life/settings/distribution',
			{ method: 'POST', body: form }
		),
		url: new URL('https://juno.test/o/acme/admin/conversations/public-life/settings/distribution')
	} as never;
};

const context = (conversation: { id: string } | null = { id: 'conversation-trusted' }) => {
	const createPlacement = vi.fn().mockResolvedValue({});
	vi.mocked(createRequestOrganizationsContext).mockReturnValue({
		repository: {
			findOrganizationBySlug: vi.fn().mockResolvedValue({ id: 'org-trusted', slug: 'acme' }),
			findConversationBySlug: vi.fn().mockResolvedValue(conversation)
		},
		embeds: {
			createPlacement,
			getDistributionConfiguration: vi.fn().mockResolvedValue({
				sources: [
					{ id: 'source-1', status: 'active' },
					{ id: 'disabled-source', status: 'disabled' }
				]
			})
		}
	} as never);
	return createPlacement;
};

describe('conversation embed distribution actions', () => {
	const revocationContext = (legacy: { sourceId: string | null; originRules: string[] | null }) => {
		const setPlacementStatus = vi.fn().mockResolvedValue({});
		const rotateLocator = vi.fn().mockResolvedValue({});
		const getPlacement = vi.fn().mockResolvedValue({ ...legacy, authorizationMode: 'legacy' });
		vi.mocked(createRequestOrganizationsContext).mockReturnValue({
			repository: {
				findOrganizationBySlug: vi.fn().mockResolvedValue({ id: 'org-trusted', slug: 'acme' }),
				findConversationBySlug: vi.fn().mockResolvedValue({ id: 'conversation-trusted' })
			},
			embeds: { setPlacementStatus, rotateLocator, getPlacement }
		} as never);
		return { setPlacementStatus, rotateLocator, getPlacement };
	};
	const statusForm = {
		placementId: 'legacy-1',
		expectedUpdatedAt: '2026-01-01T00:00:00.000Z',
		status: 'disabled'
	};

	it.each([
		{ sourceId: null, originRules: ['https://example.test'] },
		{ sourceId: 'source', originRules: null },
		{ sourceId: 'source', originRules: ['https://*.example.test'] }
	])(
		'delegates legacy disablement to the authorized repository, not the configuration editor: %j',
		async (legacy) => {
			const f = revocationContext(legacy);
			await expect(
				actions.setStatus!(
					event({
						...statusForm,
						organizationId: 'foreign',
						conversationId: 'foreign',
						sourceId: 'attacker',
						originRules: 'attacker.test',
						authorizationMode: 'conversation'
					})
				)
			).rejects.toMatchObject({ status: 303 });
			expect(f.getPlacement).not.toHaveBeenCalled();
			expect(f.setPlacementStatus).toHaveBeenCalledExactlyOnceWith({
				organizationId: 'org-trusted',
				conversationId: 'conversation-trusted',
				placementId: 'legacy-1',
				expectedUpdatedAt: new Date(statusForm.expectedUpdatedAt),
				status: 'disabled'
			});
			await expect(
				actions.setStatus!(event({ ...statusForm, status: 'active' }))
			).resolves.toMatchObject({ status: 400, data: { error: 'legacy-placement' } });
			expect(f.setPlacementStatus).toHaveBeenCalledTimes(1);
		}
	);

	it('preserves repository stale, foreign and authorization failures for disablement', async () => {
		const f = revocationContext({ sourceId: null, originRules: null });
		for (const cause of [
			new ConversationEmbedError(409, 'stale'),
			new ConversationEmbedError(404, 'placement-not-found')
		]) {
			f.setPlacementStatus.mockRejectedValueOnce(cause);
			await expect(actions.setStatus!(event(statusForm))).resolves.toMatchObject({
				status: cause.status,
				data: { error: cause.code }
			});
		}
		f.setPlacementStatus.mockImplementationOnce(() => error(403));
		await expect(actions.setStatus!(event(statusForm))).resolves.toMatchObject({
			status: 403,
			data: { error: 'not-authorized' }
		});
	});

	it('rejects malformed status or concurrency token before calling the repository', async () => {
		const f = revocationContext({ sourceId: null, originRules: null });
		for (const overrides of [{ status: 'anything' }, { expectedUpdatedAt: 'invalid' }]) {
			await expect(
				actions.setStatus!(event({ ...statusForm, ...overrides }))
			).resolves.toMatchObject({ status: 400, data: { error: 'invalid-form' } });
		}
		expect(f.setPlacementStatus).not.toHaveBeenCalled();
	});

	it('allows locator revocation without requiring legacy configuration editing', async () => {
		const f = revocationContext({ sourceId: null, originRules: null });
		await expect(actions.rotate!(event(statusForm))).rejects.toMatchObject({ status: 303 });
		expect(f.getPlacement).not.toHaveBeenCalled();
		expect(f.rotateLocator).toHaveBeenCalledExactlyOnceWith({
			organizationId: 'org-trusted',
			conversationId: 'conversation-trusted',
			placementId: 'legacy-1',
			expectedUpdatedAt: new Date(statusForm.expectedUpdatedAt)
		});
	});

	it('orchestrates creation with trusted route scope and normalized optional values', async () => {
		const createPlacement = context();
		await expect(
			actions.create!(
				event({
					organizationId: 'org-attacker',
					conversationId: 'conversation-attacker',
					name: ' Partner campaign ',
					narrowOrigins: 'yes',
					originRules: 'partner.example.org\nhttps://www.partner.example.org',
					sourceId: 'source-1',
					channel: ' newsletter '
				})
			)
		).rejects.toMatchObject({ status: 303 });
		expect(createPlacement).toHaveBeenCalledWith({
			organizationId: 'org-trusted',
			conversationId: 'conversation-trusted',
			name: 'Partner campaign',
			hostId: null,
			originRules: ['https://partner.example.org', 'https://www.partner.example.org'],
			sourceId: 'source-1',
			channel: 'newsletter'
		});
	});

	it('rejects host spoofing and accepts a blank optional description independently of source', async () => {
		const createPlacement = context();
		await expect(
			actions.create!(event({ sourceId: 'source-1', hostId: 'host-1', originRules: 'example.org' }))
		).resolves.toMatchObject({ status: 400, data: { error: 'invalid-host' } });
		expect(createPlacement).not.toHaveBeenCalled();
		await expect(
			actions.create!(
				event({
					sourceId: 'source-1',
					name: '   ',
					authorizationMode: 'legacy',
					originRules: 'example.org'
				})
			)
		).rejects.toMatchObject({ status: 303 });
		expect(createPlacement).toHaveBeenCalledWith(
			expect.objectContaining({ name: '', hostId: null, sourceId: 'source-1' })
		);
		expect(createPlacement.mock.calls[0][0]).not.toHaveProperty('authorizationMode');
	});

	it.each(['', 'foreign-source', 'disabled-source'])(
		'rejects crafted unavailable source %s before mutation',
		async (sourceId) => {
			const createPlacement = context();
			await expect(
				actions.create!(event({ name: 'Iframe', sourceId, originRules: 'example.org' }))
			).resolves.toMatchObject({ status: 400, data: { error: 'source-not-found' } });
			expect(createPlacement).not.toHaveBeenCalled();
		}
	);

	it.each([
		'',
		'https://*.example.org',
		'http://example.org',
		'https://example.org/path',
		'https://user@example.org'
	])('rejects crafted domain input %s before mutation', async (originRules) => {
		const createPlacement = context();
		await expect(
			actions.create!(event({ name: 'Iframe', sourceId: 'source-1', originRules }))
		).resolves.toMatchObject({ status: 400, data: { error: 'invalid-origin-policy' } });
		expect(createPlacement).not.toHaveBeenCalled();
	});

	it('does not mutate when the conversation is absent from the trusted tenant', async () => {
		const createPlacement = context(null);
		await expect(actions.create!(event({ name: 'Wrong tenant' }))).resolves.toMatchObject({
			status: 404
		});
		expect(createPlacement).not.toHaveBeenCalled();
	});
});
