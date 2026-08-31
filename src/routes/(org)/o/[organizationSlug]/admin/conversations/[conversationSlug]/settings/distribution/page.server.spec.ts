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
		embeds: { createPlacement }
	} as never);
	return createPlacement;
};

describe('conversation embed distribution actions', () => {
	it('orchestrates creation with trusted route scope and normalized optional values', async () => {
		const createPlacement = context();
		await expect(
			actions.create!(
				event({
					organizationId: 'org-attacker',
					conversationId: 'conversation-attacker',
					name: ' Partner campaign ',
					hostId: 'host-1',
					narrowOrigins: 'yes',
					originRules: 'https://partner.example.org\nhttps://*.campaign.example.org',
					sourceId: 'source-1',
					channel: ' newsletter '
				})
			)
		).rejects.toMatchObject({ status: 303 });
		expect(createPlacement).toHaveBeenCalledWith({
			organizationId: 'org-trusted',
			conversationId: 'conversation-trusted',
			name: ' Partner campaign ',
			hostId: 'host-1',
			originRules: ['https://partner.example.org', 'https://*.campaign.example.org'],
			sourceId: 'source-1',
			channel: 'newsletter'
		});
	});

	it('does not mutate when the conversation is absent from the trusted tenant', async () => {
		const createPlacement = context(null);
		await expect(actions.create!(event({ name: 'Wrong tenant' }))).resolves.toMatchObject({
			status: 404
		});
		expect(createPlacement).not.toHaveBeenCalled();
	});
});
