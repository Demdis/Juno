import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Statements from './+page.svelte';
import Detail from './[statementId]/+page.svelte';
import type { PageProps } from './$types';
import type { PageProps as DetailProps } from './[statementId]/$types';
import '../../../../../../../layout.css';

const routeProps = {
	form: null,
	params: { organizationSlug: 'demo', conversationSlug: 'discussion', statementId: 'opinion' }
};

const mutations = vi.hoisted(() => ({ moderate: vi.fn(), invalidate: vi.fn() }));
vi.mock('./moderation.remote', () => ({ moderateStatement: mutations.moderate }));
vi.mock('$app/navigation', () => ({ invalidateAll: mutations.invalidate }));
vi.mock('$app/paths', () => ({ base: '', assets: '', resolve: (path: string) => path }));
vi.mock('$lib/paraglide/messages', async (original) => ({
	...(await original<typeof import('$lib/paraglide/messages')>()),
	organization_statement_status_pending: () =>
		'Čakajúci názor vyžadujúci posúdenie moderátorom diskusie',
	organization_statement_filter_pending: () =>
		'Čakajúce názory vyžadujúce posúdenie moderátorom diskusie',
	organization_admin_moderation_ai_badge_flagged: () =>
		'Umelá inteligencia odporúča podrobné preskúmanie tohto názoru moderátorom'
}));

function data(canModerate = true, canCreateStatements = true) {
	const statement = {
		id: 'opinion',
		number: 14,
		body: 'LongOpinionWithoutSpaces'.repeat(30),
		status: 'draft',
		authorName: 'LongAuthor'.repeat(12),
		createdAt: '2026-10-17T12:00:00Z',
		updatedAt: '2026-10-17T12:00:00Z',
		moderatedAt: null,
		rejectionComment: null,
		rejectionType: null,
		originalLanguage: 'en',
		translations: [],
		author: null,
		position: null,
		votes: { total: 0, agree: 0, disagree: 0, skip: 0 },
		moderation: {
			status: 'complete',
			verdict: 'flagged',
			reasons: ['VeryLongUnknownReason'.repeat(20)],
			confidence: 0.9,
			model: 'advisory',
			assessedAt: '2026-10-17T12:00:00Z'
		}
	};
	return {
		organization: { slug: 'demo' },
		conversation: {
			slug: 'discussion',
			title: 'Discussion',
			defaultLanguage: 'en',
			additionalLanguages: []
		},
		conversationPermissions: { canModerate, canCreateStatements },
		statements: [statement],
		statement
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	mutations.moderate.mockResolvedValue({ id: 'opinion', status: 'published' });
	mutations.invalidate.mockResolvedValue(undefined);
});

describe('opinion list containment and moderation', () => {
	it.each([1100, 760, 360])(
		'contains long localized labels and scrolls only the table at %ipx available width',
		async (width) => {
			await render(Statements, { ...routeProps, data: data() as unknown as PageProps['data'] });
			const root = document.querySelector('.statement-inventory')!.parentElement!;
			root.style.width = `${width}px`;
			root.style.maxWidth = '100vw';
			await expect
				.element(page.getByRole('button', { name: 'Confirm', exact: true }))
				.toBeVisible();
			const container = root.querySelector<HTMLElement>('[data-slot="table-container"]')!;
			const row = root.querySelector('tbody tr')!;
			const status = row.children[2] as HTMLElement;
			const actions = row.children[3] as HTMLElement;
			const statusRect = status.getBoundingClientRect();
			expect(container.clientWidth).toBeLessThanOrEqual(root.clientWidth);
			expect(root.scrollWidth).toBeLessThanOrEqual(root.clientWidth + 1);
			expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
				document.documentElement.clientWidth + 1
			);
			for (const badge of status.querySelectorAll<HTMLElement>('[data-slot="badge"]')) {
				expect(badge.getBoundingClientRect().right).toBeLessThanOrEqual(statusRect.right);
				expect(badge.scrollWidth).toBeLessThanOrEqual(badge.clientWidth + 1);
				expect(badge.getBoundingClientRect().right).toBeLessThanOrEqual(
					actions.getBoundingClientRect().left
				);
			}
			if (width < 1024) {
				expect(container.scrollWidth).toBeGreaterThan(container.clientWidth);
				container.scrollLeft = container.scrollWidth;
				expect(container.scrollLeft).toBeGreaterThan(0);
				expect(actions.getBoundingClientRect().right).toBeLessThanOrEqual(
					container.getBoundingClientRect().right + 1
				);
			}
		}
	);
	it('confirms from the list, refreshes canonical data and removes all controls after review', async () => {
		const original = data();
		const view = await render(Statements, {
			...routeProps,
			data: original as unknown as PageProps['data']
		});
		await page.getByRole('button', { name: 'Confirm', exact: true }).click();
		await expect.poll(() => mutations.invalidate.mock.calls.length).toBe(1);
		expect(mutations.moderate).toHaveBeenCalledWith(
			expect.objectContaining({
				organizationSlug: 'demo',
				conversationSlug: 'discussion',
				statementId: 'opinion',
				decision: 'published'
			})
		);
		await view.rerender({
			data: {
				...original,
				statements: [{ ...original.statement, status: 'published' }]
			} as unknown as PageProps['data']
		});
		await expect
			.element(page.getByRole('button', { name: 'Confirm', exact: true }))
			.not.toBeInTheDocument();
		// Reviewed opinions are not re-moderated from the list, so Deny disappears as well.
		await expect
			.element(page.getByRole('button', { name: 'Deny', exact: true }))
			.not.toBeInTheDocument();
	});
	it('requires a reason from detail and preserves the original wording', async () => {
		const original = data();
		await render(Detail, { ...routeProps, data: original as unknown as DetailProps['data'] });
		await page.getByRole('button', { name: 'Deny', exact: true }).click();
		await expect
			.element(page.getByRole('button', { name: 'Deny opinion', exact: true }))
			.toBeDisabled();
		await page
			.getByRole('textbox', { name: 'Reason for denying opinion #14' })
			.fill('Not relevant to this conversation');
		await page.getByRole('button', { name: 'Deny opinion', exact: true }).click();
		await expect.poll(() => mutations.invalidate.mock.calls.length).toBe(1);
		expect(mutations.moderate).toHaveBeenCalledWith(
			expect.objectContaining({
				decision: 'rejected',
				rejectionType: 'other',
				rejectionComment: 'Not relevant to this conversation'
			})
		);
		expect(document.body.textContent).toContain(original.statement.body);
	});
	it('shows an actionable error and retains the denial reason when the server refuses', async () => {
		mutations.moderate.mockRejectedValue(new Error('Forbidden'));
		await render(Statements, { ...routeProps, data: data() as unknown as PageProps['data'] });
		await page.getByRole('button', { name: 'Deny', exact: true }).click();
		await page
			.getByRole('textbox', { name: 'Reason for denying opinion #14' })
			.fill('Saved reason');
		await page.getByRole('button', { name: 'Deny opinion', exact: true }).click();
		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent('Could not update this opinion');
		await expect
			.element(page.getByRole('textbox', { name: 'Reason for denying opinion #14' }))
			.toHaveValue('Saved reason');
		expect(mutations.invalidate).not.toHaveBeenCalled();
	});
	it('shows no moderation controls for view-only users at either entry point', async () => {
		const list = await render(Statements, {
			...routeProps,
			data: data(false, false) as unknown as PageProps['data']
		});
		await expect
			.element(page.getByRole('button', { name: 'Confirm', exact: true }))
			.not.toBeInTheDocument();
		await list.unmount();
		await render(Detail, {
			...routeProps,
			data: data(false, false) as unknown as DetailProps['data']
		});
		await expect
			.element(page.getByRole('button', { name: 'Deny', exact: true }))
			.not.toBeInTheDocument();
		expect(mutations.moderate).not.toHaveBeenCalled();
	});
});
