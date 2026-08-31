import { createRequestOrganizationsContext } from '$lib/server/repositories/request-organizations';
import { describe, expect, it, vi } from 'vitest';
import { actions, load } from './+page.server';

vi.mock('$lib/server/repositories/request-organizations', () => ({
	createRequestOrganizationsContext: vi.fn()
}));

const request = (values: Record<string, string>) => {
	const form = new FormData();
	for (const [key, value] of Object.entries(values)) form.set(key, value);
	return new Request('https://juno.test/o/acme/admin/settings/embeds', {
		method: 'POST',
		body: form
	});
};

const event = (body: Record<string, string> = {}) =>
	({
		params: { organizationSlug: 'acme' },
		request: request(body),
		url: new URL('https://juno.test/o/acme/admin/settings/embeds'),
		parent: vi.fn().mockResolvedValue({ organization: { id: 'org-trusted', slug: 'acme' } })
	}) as never;

describe('organization embed settings server', () => {
	it('loads through independently authorized embed repository methods', async () => {
		const embeds = {
			getPolicy: vi.fn().mockResolvedValue(null),
			listHosts: vi.fn().mockResolvedValue([])
		};
		vi.mocked(createRequestOrganizationsContext).mockReturnValue({ embeds } as never);
		await expect(load(event())).resolves.toMatchObject({ policy: null, hosts: [] });
		expect(embeds.getPolicy).toHaveBeenCalledWith('org-trusted');
		expect(embeds.listHosts).toHaveBeenCalledWith('org-trusted');
	});

	it('normalizes form lines and never accepts an organization id from the browser', async () => {
		const updatePolicy = vi.fn().mockResolvedValue({});
		vi.mocked(createRequestOrganizationsContext).mockReturnValue({
			repository: {
				findOrganizationBySlug: vi.fn().mockResolvedValue({ id: 'org-trusted', slug: 'acme' })
			},
			embeds: { updatePolicy }
		} as never);
		await expect(
			actions.updatePolicy!(
				event({
					organizationId: 'org-attacker',
					mode: 'allowlist',
					originRules: ' https://example.org\nhttps://*.partner.example.org ',
					expectedUpdatedAt: ''
				})
			)
		).rejects.toMatchObject({ status: 303 });
		expect(updatePolicy).toHaveBeenCalledWith({
			organizationId: 'org-trusted',
			mode: 'allowlist',
			originRules: ['https://example.org', 'https://*.partner.example.org'],
			expectedUpdatedAt: null
		});
	});

	it('returns not found before repository mutation for an unknown tenant', async () => {
		const updatePolicy = vi.fn();
		vi.mocked(createRequestOrganizationsContext).mockReturnValue({
			repository: { findOrganizationBySlug: vi.fn().mockResolvedValue(null) },
			embeds: { updatePolicy }
		} as never);
		await expect(actions.updatePolicy!(event({ mode: 'disabled' }))).resolves.toMatchObject({
			status: 404
		});
		expect(updatePolicy).not.toHaveBeenCalled();
	});
});
