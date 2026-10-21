import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import Distribution from './+page.svelte';
import type { PageData, PageProps } from './$types';

const pageContext = {
	params: { organizationSlug: 'acme', conversationSlug: 'public-life' },
	form: null
} satisfies Pick<PageProps, 'params' | 'form'>;

// SSR-only: no browser/auth state is needed to verify the read-only control boundary.
describe('legacy iframe revocation controls', () => {
	it.each(['active', 'disabled'])(
		'renders restrictive controls for a %s read-only iframe',
		(status) => {
			const { body } = render(Distribution, {
				props: {
					...pageContext,
					data: {
						conversation: { title: 'Conversation' },
						sources: [],
						placements: [
							{
								id: 'legacy',
								name: 'Legacy iframe',
								locator: 'opaque-locator',
								authorizationMode: 'legacy',
								readOnly: true,
								sourceId: null,
								originRules: null,
								status,
								updatedAt: '2026-01-01T00:00:00.000Z',
								markup: '<script></script>',
								origins: {
									organization: 'https://example.test',
									host: 'https://example.test',
									placement: 'Inherited',
									effective: 'https://example.test',
									hostIdentityEligibleOrigins: []
								}
							}
						]
					} as unknown as PageData
				}
			});
			const article = body.match(/<article[\s\S]*?<\/article>/)?.[0];
			expect(article).toBeDefined();
			expect(article).not.toContain('action="?/update"');
			expect(article).toContain('action="?/rotate"');
			expect(article).toContain('name="expectedUpdatedAt" value="2026-01-01T00:00:00.000Z"');
			if (status === 'active') {
				expect(article).toContain('action="?/setStatus"');
				expect(article).toContain('name="status" value="disabled"');
			} else {
				expect(article).not.toContain('action="?/setStatus"');
			}
			expect(article).not.toContain('name="status" value="active"');
		}
	);
});
