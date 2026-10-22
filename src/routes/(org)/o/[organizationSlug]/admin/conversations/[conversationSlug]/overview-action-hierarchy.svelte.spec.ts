import { page, userEvent } from 'vitest/browser';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import * as m from '$lib/paraglide/messages';
import Overview from './+page.svelte';
import type { PageProps } from './$types';

vi.mock('$app/forms', () => ({ enhance: () => ({ destroy() {} }) }));

const clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
afterEach(() => {
	if (clipboardDescriptor) Object.defineProperty(navigator, 'clipboard', clipboardDescriptor);
	else Reflect.deleteProperty(navigator, 'clipboard');
});

function fixture(overrides: Record<string, unknown> = {}) {
	return {
		organization: { slug: 'demo' },
		conversation: {
			id: 'conversation',
			slug: 'overview-test',
			status: 'open',
			accessMode: 'public_listed',
			defaultLanguage: 'en',
			additionalLanguages: [],
			votingButtons: null,
			createdAt: '2026-01-01T00:00:00.000Z',
			updatedAt: '2026-01-02T00:00:00.000Z',
			statementCount: 1234,
			pendingStatementCount: 2,
			voteCount: 5678,
			participantCount: 91
		},
		conversationPermissions: { canModerate: true, canPublish: true, canReadStatements: true },
		permissions: { canReadSources: true },
		activeSources: [],
		sourceSummary: [],
		activityTimeline: [],
		clusteringPublished: false,
		pendingStatements: [1, 2].map((number) => ({
			id: `statement-${number}`,
			number,
			body: `Pending opinion ${number}`,
			createdAt: '2026-01-01T00:00:00.000Z',
			author: null,
			moderation: null
		})),
		...overrides
	} as unknown as PageProps['data'];
}

async function mount(data = fixture()) {
	return render(Overview, {
		data,
		form: null,
		params: { organizationSlug: 'demo', conversationSlug: 'overview-test' }
	});
}

describe('conversation overview action hierarchy', () => {
	it('puts canonical voting and public report first, with adjacent canonical copy and compact counts', async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
		await mount();
		const voting = page.getByRole('link', { name: 'Open voting' });
		await expect.element(voting).toHaveAttribute('href', '/o/demo/c/overview-test');
		await expect
			.element(page.getByRole('link', { name: m.conversation_report_view_public() }))
			.toHaveAttribute('href', '/o/demo/c/overview-test/report');
		await page.getByRole('button', { name: 'Copy voting link' }).click();
		expect(writeText).toHaveBeenCalledWith(`${location.origin}/o/demo/c/overview-test`);
		await expect
			.element(page.getByRole('status'))
			.toHaveTextContent(m.conversation_admin_link_copied_feedback());
		const summary = document.querySelector('dl')!;
		expect(summary.querySelectorAll('dd')).toHaveLength(4);
		expect(
			[...summary.querySelectorAll('dd')].map((element) => element.textContent?.trim())
		).toEqual([1234, 2, 5678, 91].map((value) => new Intl.NumberFormat('en').format(value)));
	});

	it.each(['rejected', 'absent'] as const)(
		'offers an untracked selectable canonical URL without source-read permission when clipboard is %s',
		async (failure) => {
			const writeText = vi.fn().mockRejectedValue(new Error('Clipboard denied'));
			Object.defineProperty(navigator, 'clipboard', {
				configurable: true,
				value: failure === 'absent' ? undefined : { writeText }
			});
			await mount(fixture({ permissions: { canReadSources: false } }));
			await page.getByRole('button', { name: 'Copy voting link' }).click();
			await expect
				.element(page.getByRole('status'))
				.toHaveTextContent('Could not copy automatically. Select and copy the voting URL below.');
			const fallback = page.getByRole('textbox', { name: 'Canonical voting URL', exact: true });
			const canonicalUrl = `${location.origin}/o/demo/c/overview-test`;
			await expect.element(fallback).toHaveValue(canonicalUrl);
			await expect.element(fallback).toHaveAttribute('readonly');
			await fallback.click();
			const input = document.querySelector<HTMLInputElement>('#canonical-voting-url')!;
			expect(input.selectionStart).toBe(0);
			expect(input.selectionEnd).toBe(canonicalUrl.length);
			expect(new URL(input.value).search).toBe('');
			await expect
				.element(page.getByRole('button', { name: m.conversation_admin_link_title(), exact: true }))
				.not.toBeInTheDocument();
			if (failure === 'rejected') expect(writeText).toHaveBeenCalledWith(canonicalUrl);
		}
	);

	it('keeps source/channel controls behind a keyboard-dismissible dialog', async () => {
		await mount();
		await expect
			.element(page.getByRole('textbox', { name: m.conversation_admin_link_channel_label() }))
			.not.toBeInTheDocument();
		const trigger = page.getByRole('button', {
			name: m.conversation_admin_link_title(),
			exact: true
		});
		await trigger.click();
		await expect.element(page.getByRole('dialog')).toBeVisible();
		await expect
			.element(page.getByRole('textbox', { name: m.conversation_admin_link_channel_label() }))
			.toBeVisible();
		await page
			.getByRole('textbox', { name: m.conversation_admin_link_channel_label() })
			.fill('Newsletter');
		await expect
			.element(page.getByRole('textbox', { name: m.conversation_admin_link_preview_label() }))
			.toHaveValue('/o/demo/c/overview-test?channel=Newsletter');
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		await expect.element(trigger).toHaveFocus();
	});

	it('renders only the next pending item, preserves skip/rejection/approval forms and links the full inventory', async () => {
		await mount();
		await expect.element(page.getByText('Pending opinion 1', { exact: true })).toBeVisible();
		await expect
			.element(page.getByText('Pending opinion 2', { exact: true }))
			.not.toBeInTheDocument();
		await expect
			.element(page.getByRole('link', { name: 'View all opinions' }))
			.toHaveAttribute('href', '/o/demo/admin/conversations/overview-test/statements');
		await page.getByRole('button', { name: m.organization_admin_skip(), exact: true }).click();
		await expect.element(page.getByText('Pending opinion 2', { exact: true })).toBeVisible();
		await expect
			.element(page.getByText('Pending opinion 1', { exact: true }))
			.not.toBeInTheDocument();
		const approve = document.querySelector('form[action="?/approve"]') as HTMLFormElement;
		expect(new FormData(approve).get('statementId')).toBe('statement-2');
		await page.getByRole('button', { name: m.organization_admin_reject(), exact: true }).click();
		await page.getByRole('button', { name: 'Other', exact: true }).click();
		await expect
			.element(page.getByRole('textbox', { name: 'Comment' }))
			.toHaveAttribute('required');
		const reject = document.querySelector('form[action="?/reject"]') as HTMLFormElement;
		expect(new FormData(reject).get('statementId')).toBe('statement-2');
		expect(new FormData(reject).get('rejectionType')).toBe('other');
	});

	it('retains lifecycle confirmation and optimistic concurrency fields', async () => {
		await mount();
		await page
			.getByRole('button', { name: m.conversation_admin_lifecycle_close_action(), exact: true })
			.click();
		await expect.element(page.getByRole('dialog')).toBeVisible();
		await expect
			.element(page.getByRole('heading', { name: 'Close this conversation?' }))
			.toBeVisible();
		const form = document.querySelector('form[action="?/close"]') as HTMLFormElement;
		expect(new FormData(form).get('expectedStatus')).toBe('open');
		expect(new FormData(form).get('expectedUpdatedAt')).toBe('2026-01-02T00:00:00.000Z');
		await page.getByRole('button', { name: m.organization_admin_cancel(), exact: true }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	});

	it('does not expose unavailable reports, source controls or moderation to read-only users', async () => {
		const base = fixture();
		await mount(
			fixture({
				conversation: { ...base.conversation, accessMode: 'private' },
				conversationPermissions: { canModerate: false, canPublish: false, canReadStatements: true },
				permissions: { canReadSources: false },
				pendingStatements: []
			})
		);
		await expect
			.element(page.getByRole('button', { name: m.conversation_report_view_public() }))
			.toBeDisabled();
		await expect
			.element(page.getByRole('button', { name: m.conversation_admin_link_title(), exact: true }))
			.not.toBeInTheDocument();
		await expect
			.element(page.getByRole('button', { name: m.organization_admin_approve(), exact: true }))
			.not.toBeInTheDocument();
		await expect
			.element(
				page.getByRole('button', {
					name: m.conversation_admin_lifecycle_close_action(),
					exact: true
				})
			)
			.not.toBeInTheDocument();
	});
});
