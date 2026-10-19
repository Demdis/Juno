import type { SubmitFunction } from '@sveltejs/kit';
import { tick } from 'svelte';
import { defaultVotingButtonIcons } from '$lib/conversation-voting/voting-buttons';
import * as m from '$lib/paraglide/messages';
import { locales, setLocale } from '$lib/paraglide/runtime';
import { cdp, page } from 'vitest/browser';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import Settings from './+page.svelte';
import type { PageProps } from './$types';

const enhanced = vi.hoisted(() => ({ submit: undefined as SubmitFunction | undefined }));
vi.mock('$app/forms', () => ({
	enhance: (_element: HTMLFormElement, submit: SubmitFunction) => {
		enhanced.submit = submit;
		return { destroy() {} };
	}
}));
vi.mock('svelte-sonner', () => ({ toast: { success: vi.fn() } }));

function initialData() {
	return {
		languageOptions: [{ code: 'en', label: 'English' }],
		conversation: {
			title: 'Initial title',
			description: 'Initial description',
			coverImage: null,
			defaultLanguage: 'en',
			additionalLanguages: [],
			accessMode: 'public_listed',
			votingContent: {},
			reportContent: {},
			votingButtons: null,
			authenticationRequired: false,
			participantStatementsEnabled: true,
			pendingStatementsVisible: false,
			butterflyEnabled: false
		}
	} as unknown as PageProps['data'];
}

// Exercise the page's enhance callback against actual DOM controls. The update double models
// SvelteKit's reset/invalidation followed by applyAction for every same-page result.
// In particular, applying an error replaces the form with an error page (no network/auth).
async function submitSettings(
	result: Parameters<Exclude<Awaited<ReturnType<SubmitFunction>>, void>>[0]['result'],
	refresh: () => Promise<unknown>,
	whilePending?: () => Promise<void>,
	afterApply?: () => Promise<void>
) {
	const formElement = document.querySelector('form')!;
	const action = new URL(location.href);
	const formData = new FormData(formElement);
	const callback = await enhanced.submit!({
		action,
		formData,
		formElement,
		controller: new AbortController(),
		cancel() {},
		submitter: null
	});
	await tick();
	await whilePending?.();
	const applyAction = vi.fn(async () => {
		if (result.type === 'error') formElement.remove();
		if (result.type === 'success') {
			// Installed Kit client.js reset_focus, no autofocus/fragment branch:
			// a real focusable BODY reset, not blur() or a synthetic focus event.
			const root = document.body;
			const tabindex = root.getAttribute('tabindex');
			root.tabIndex = -1;
			root.focus({ preventScroll: true, ...{ focusVisible: false } });
			if (tabindex !== null) root.setAttribute('tabindex', tabindex);
			else root.removeAttribute('tabindex');
			expect(document.activeElement).toBe(root);
		}
		await afterApply?.();
	});
	const update = vi.fn(async (options?: { reset?: boolean; invalidateAll?: boolean }) => {
		if (result.type === 'success') {
			if (options?.reset !== false) formElement.reset();
			if (options?.invalidateAll !== false) await refresh();
		}
		await applyAction();
	});
	if (callback) await callback({ action, formData, formElement, result, update });
	await tick();
	return { formData, update, applyAction };
}

function selectCover(name: string) {
	const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
	const transfer = new DataTransfer();
	transfer.items.add(new File(['image bytes'], name, { type: 'image/png' }));
	input.files = transfer.files;
	input.dispatchEvent(new Event('change', { bubbles: true }));
	return input;
}

describe('conversation settings repeated saves', () => {
	beforeEach(() => {
		vi.clearAllMocks();
		setLocale('en', { reload: false });
	});

	it('preserves native and bound values across saves while refreshing canonical data', async () => {
		const { toast } = await import('svelte-sonner');
		const data = initialData();
		const view = await render(Settings, {
			data,
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		await page
			.getByRole('textbox', { name: m.organization_admin_title_label(), exact: true })
			.fill('  Changed title  ');
		await page
			.getByRole('textbox', { name: m.organization_admin_conversation_description_aria_label() })
			.fill('  Changed description  ');
		await page
			.getByRole('switch', { name: m.organization_admin_authentication_require(), exact: true })
			.click();

		const refresh = vi.fn(async () => {
			await view.rerender({
				data: {
					...data,
					conversation: {
						...data.conversation,
						title: 'Changed title',
						description: 'Changed description',
						authenticationRequired: true
					}
				},
				form: { success: true }
			});
		});
		const success = { type: 'success', status: 200, data: { success: true } } as const;
		for (let save = 0; save < 2; save++) {
			const { formData, update } = await submitSettings(success, refresh, async () => {
				await expect
					.element(page.getByRole('button', { name: m.conversation_admin_settings_saving() }))
					.toBeDisabled();
				expect(document.querySelector('fieldset')?.inert).toBe(true);
			});
			expect(formData.get('title')).toBe(save === 0 ? '  Changed title  ' : 'Changed title');
			expect(formData.get('description')).toBe(
				save === 0 ? '  Changed description  ' : 'Changed description'
			);
			expect(formData.get('authenticationRequired')).toBe('on');
			expect(update).toHaveBeenCalledWith({ reset: false });
		}
		expect(refresh).toHaveBeenCalledTimes(2);
		expect(toast.success).toHaveBeenCalledTimes(2);
		expect(toast.success).toHaveBeenCalledWith(m.organization_admin_settings_saved());
		// Success has no competing visible inline message in a JavaScript-enabled browser.
		await expect.element(page.getByRole('status')).not.toBeInTheDocument();

		await page
			.getByRole('textbox', { name: m.organization_admin_title_label(), exact: true })
			.fill('Next edit');
		const next = await submitSettings(success, async () => {
			await view.rerender({
				data: { ...data, conversation: { ...data.conversation, title: 'Next edit' } }
			});
		});
		expect(next.formData.get('title')).toBe('Next edit');
		expect(new FormData(document.querySelector('form')!).get('title')).toBe('Next edit');
	});

	it('disables the submit button and prevents duplicate submission throughout a pending save', async () => {
		await render(Settings, {
			data: initialData(),
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		const checkPending = async () => {
			const button = page.getByRole('button', { name: m.conversation_admin_settings_saving() });
			await expect.element(button).toBeDisabled();
			await expect.element(button).toHaveAttribute('aria-busy', 'true');
			const formElement = document.querySelector('form')!;
			const cancel = vi.fn();
			const duplicate = await enhanced.submit!({
				action: new URL(location.href),
				formData: new FormData(formElement),
				formElement,
				controller: new AbortController(),
				cancel,
				submitter: null
			});
			expect(cancel).toHaveBeenCalledOnce();
			expect(duplicate).toBeUndefined();
		};
		const refresh = vi.fn(checkPending);
		await submitSettings(
			{ type: 'success', status: 200, data: { success: true } },
			refresh,
			checkPending
		);
		expect(refresh).toHaveBeenCalledOnce();
		await expect
			.element(page.getByRole('button', { name: m.organization_admin_save_changes() }))
			.toBeEnabled();
	});

	it.each(locales)(
		'exposes one %s polite atomic Saving region in Chromium AX outside the inert controls',
		async (locale) => {
			setLocale(locale, { reload: false });
			await render(Settings, {
				data: initialData(),
				form: null,
				params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
			});
			const region = document.querySelector<HTMLElement>('[aria-live="polite"]')!;
			expect(region.textContent?.trim()).toBe('');
			await submitSettings(
				{ type: 'success', status: 200, data: { success: true } },
				async () => {},
				async () => {
					expect(region.isConnected).toBe(true);
					expect(region.closest('[inert]')).toBeNull();
					expect(region.getAttribute('aria-atomic')).toBe('true');
					expect(region.textContent?.trim()).toBe(m.conversation_admin_settings_saving());
					// Unlike ariaSnapshot, CDP reads Chromium's exposed accessibility tree.
					const session = cdp();
					const { frameTree } = await session.send('Page.getFrameTree');
					const frames = [frameTree, ...(frameTree.childFrames ?? [])];
					const frame = frames.find(({ frame }) => frame.url === location.href)!.frame;
					const { nodes } = await session.send('Accessibility.getFullAXTree', {
						frameId: frame.id
					});
					const pending = nodes.filter(
						(node) => !node.ignored && node.name?.value === m.conversation_admin_settings_saving()
					);
					expect(pending.filter((node) => node.role?.value === 'StaticText')).toHaveLength(1);
					const live = nodes.find(
						(node) =>
							!node.ignored &&
							node.name?.value === m.organization_admin_settings_conversation_title() &&
							node.properties?.some((property) => property.name === 'live')
					);
					expect(live?.properties).toEqual(
						expect.arrayContaining([
							expect.objectContaining({
								name: 'live',
								value: expect.objectContaining({ value: 'polite' })
							}),
							expect.objectContaining({
								name: 'atomic',
								value: expect.objectContaining({ value: true })
							})
						])
					);
				}
			);
			expect(document.querySelector('[aria-live="polite"]')).toBe(region);
			expect(region.textContent?.trim()).toBe('');
		}
	);

	it.each([
		{ type: 'success', status: 200, data: { success: true } } as const,
		{ type: 'failure', status: 400, data: {} } as const,
		{ type: 'error', status: 500, error: { message: 'Transport error' } } as const
	])('returns lost focus after $type without resetting the form', async (result) => {
		await render(Settings, {
			data: initialData(),
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		const target = document.querySelector<HTMLInputElement>('input[name="title"]')!;
		target.focus();
		expect(document.activeElement).toBe(target);
		await submitSettings(
			result,
			async () => {},
			async () => {
				await expect.poll(() => document.activeElement).toBe(document.body);
			}
		);
		expect(document.activeElement).toBe(target);
	});

	it('returns focus to Save when a successful upload consumes the focused file input', async () => {
		await render(Settings, {
			data: initialData(),
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		const input = selectCover('focused.png');
		await tick();
		input.focus();
		expect(document.activeElement).toBe(input);
		await submitSettings({ type: 'success', status: 200, data: { success: true } }, async () => {});
		expect(input.isConnected).toBe(false);
		expect(document.activeElement).toBe(document.querySelector('button[type="submit"]'));
	});

	it('does not steal focus moved outside while saving', async () => {
		await render(Settings, {
			data: initialData(),
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		const outside = document.createElement('button');
		document.body.appendChild(outside);
		try {
			document.querySelector<HTMLInputElement>('input[name="title"]')!.focus();
			await submitSettings(
				{ type: 'success', status: 200, data: { success: true } },
				async () => {},
				async () => {
					outside.focus();
				}
			);
			expect(document.activeElement).toBe(outside);
		} finally {
			outside.remove();
		}
	});

	it.each(['before reply', 'during update', 'last outside wins'])(
		'preserves outside intent through Kit BODY reset: %s',
		async (timing) => {
			await render(Settings, {
				data: initialData(),
				form: null,
				params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
			});
			const first = document.createElement('button');
			const last = document.createElement('button');
			document.body.appendChild(first);
			document.body.appendChild(last);
			try {
				document.querySelector<HTMLButtonElement>('button[type="submit"]')!.focus();
				await submitSettings(
					{ type: 'success', status: 200, data: { success: true } },
					async () => {
						// This runs inside the awaited update, after callback entry.
						await tick();
						if (timing !== 'before reply') last.focus();
						await tick();
					},
					async () => {
						if (timing !== 'during update') first.focus();
					}
				);
				expect(document.activeElement).toBe(timing === 'before reply' ? first : last);
			} finally {
				first.remove();
				last.remove();
			}
		}
	);

	it.each(['failure', 'error'] as const)(
		'keeps deliberately moved outside focus on $type without a success reset',
		async (type) => {
			await render(Settings, {
				data: initialData(),
				form: null,
				params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
			});
			const outside = document.createElement('button');
			document.body.appendChild(outside);
			try {
				document.querySelector<HTMLButtonElement>('button[type="submit"]')!.focus();
				await submitSettings(
					type === 'error'
						? { type, status: 500, error: { message: 'Transport error' } }
						: { type, status: 400, data: {} },
					async () => {},
					async () => outside.focus()
				);
				expect(document.activeElement).toBe(outside);
			} finally {
				outside.remove();
			}
		}
	);

	it('does not substitute old Save for disconnected outside intent after Kit reset', async () => {
		await render(Settings, {
			data: initialData(),
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		const outside = document.createElement('button');
		document.body.appendChild(outside);
		const save = document.querySelector<HTMLButtonElement>('button[type="submit"]')!;
		save.focus();
		const restore = vi.spyOn(save, 'focus');
		try {
			await submitSettings(
				{ type: 'success', status: 200, data: { success: true } },
				async () => outside.remove(),
				async () => outside.focus()
			);
			expect(restore).not.toHaveBeenCalled();
			expect(document.activeElement).toBe(document.body);
		} finally {
			outside.remove();
		}
	});

	it('does not override another control focused after Kit reset', async () => {
		await render(Settings, {
			data: initialData(),
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		const outside = document.createElement('button');
		document.body.appendChild(outside);
		try {
			document.querySelector<HTMLButtonElement>('button[type="submit"]')!.focus();
			await submitSettings(
				{ type: 'success', status: 200, data: { success: true } },
				async () => {},
				undefined,
				async () => outside.focus()
			);
			expect(document.activeElement).toBe(outside);
		} finally {
			outside.remove();
		}
	});

	it('does not restore outside intent when async successful update unmounts the page', async () => {
		const view = await render(Settings, {
			data: initialData(),
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		const outside = document.createElement('button');
		document.body.appendChild(outside);
		try {
			document.querySelector<HTMLButtonElement>('button[type="submit"]')!.focus();
			const restore = vi.spyOn(outside, 'focus');
			await submitSettings(
				{ type: 'success', status: 200, data: { success: true } },
				async () => {
					await view.unmount();
					restore.mockClear();
				},
				async () => outside.focus()
			);
			expect(restore).not.toHaveBeenCalled();
			expect(document.activeElement).toBe(document.body);
		} finally {
			outside.remove();
		}
	});

	it('does not restore focus after navigation unmounts the page', async () => {
		const view = await render(Settings, {
			data: initialData(),
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		const target = document.querySelector<HTMLInputElement>('input[name="title"]')!;
		target.focus();
		const focus = vi.spyOn(target, 'focus');
		await submitSettings(
			{ type: 'redirect', status: 303, location: '/destination' },
			async () => {},
			async () => {
				await view.unmount();
			}
		);
		expect(target.isConnected).toBe(false);
		expect(focus).not.toHaveBeenCalled();
		expect(document.activeElement).toBe(document.body);
	});

	it('reconciles canonical Markdown, languages, voting buttons, access and every switch', async () => {
		const data = initialData();
		data.languageOptions = [
			{ code: 'en', label: 'English' },
			{ code: 'cs', label: 'Čeština' }
		] as unknown as PageProps['data']['languageOptions'];
		const view = await render(Settings, {
			data,
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		const canonical = {
			...data,
			conversation: {
				...data.conversation,
				description: null,
				defaultLanguage: 'cs',
				additionalLanguages: [],
				accessMode: 'private' as const,
				authenticationRequired: true,
				participantStatementsEnabled: false,
				pendingStatementsVisible: true,
				butterflyEnabled: true,
				votingContent: { cs: { headerMarkdown: 'Voting header', footerMarkdown: 'Voting footer' } },
				reportContent: { cs: { headerMarkdown: 'Report header', footerMarkdown: null } },
				votingButtons: {
					icons: { ...defaultVotingButtonIcons, agree: 'check' as const },
					translations: { cs: { agree: 'Ano', skip: 'Další', disagree: 'Ne' } }
				}
			}
		};
		const refresh = async () => {
			await view.rerender({ data: canonical, form: { success: true } });
		};
		const success = { type: 'success', status: 200, data: { success: true } } as const;
		await submitSettings(success, refresh);
		const next = await submitSettings(success, refresh);
		expect(next.formData.get('description')).toBe('');
		expect(next.formData.getAll('languages')).toEqual(['cs']);
		expect(next.formData.get('accessMode')).toBe('private');
		expect(next.formData.get('votingHeader-cs')).toBe('Voting header');
		expect(next.formData.get('votingFooter-cs')).toBe('Voting footer');
		expect(next.formData.get('reportHeader-cs')).toBe('Report header');
		expect(next.formData.has('votingHeader-en')).toBe(false);
		expect(next.formData.get('votingButtonsEnabled')).toBe('on');
		expect(next.formData.get('votingButtonLabel-cs-agree')).toBe('Ano');
		expect(next.formData.get('votingButtonLabel-cs-skip')).toBe('Další');
		expect(next.formData.get('votingButtonLabel-cs-disagree')).toBe('Ne');
		expect(next.formData.get('votingButtonIcon-agree')).toBe('check');
		for (const field of [
			'authenticationRequired',
			'pendingStatementsVisible',
			'butterflyEnabled'
		]) {
			expect(next.formData.get(field)).toBe('on');
		}
		expect(next.formData.has('participantStatementsEnabled')).toBe(false);
		await expect
			.element(
				page.getByRole('textbox', { name: m.organization_admin_conversation_header_aria_label() })
			)
			.toHaveTextContent('Voting header');
		await expect
			.element(
				page.getByRole('textbox', { name: m.organization_admin_conversation_footer_aria_label() })
			)
			.toHaveTextContent('Voting footer');
		await expect
			.element(
				page.getByRole('textbox', {
					name: m.organization_admin_conversation_report_header_aria_label()
				})
			)
			.toHaveTextContent('Report header');
	});

	it('consumes a successful cover upload once and preserves a replacement upload on failure', async () => {
		const data = initialData();
		const view = await render(Settings, {
			data,
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		const originalInput = selectCover('first.png');
		await tick();
		const canonical = {
			...data,
			conversation: { ...data.conversation, coverImage: '/saved-cover.png' }
		};
		const refresh = async () => {
			await view.rerender({ data: canonical, form: { success: true } });
		};
		const success = { type: 'success', status: 200, data: { success: true } } as const;
		const uploaded = await submitSettings(success, refresh);
		expect(uploaded.formData.get('coverImageAction')).toBe('upload');
		expect((uploaded.formData.get('coverImage') as File).name).toBe('first.png');
		expect(document.querySelector('input[type="file"]')).not.toBe(originalInput);
		expect(
			document.querySelector('[data-slot="cover-image-upload"] img')?.getAttribute('src')
		).toBe('/saved-cover.png');
		const repeated = await submitSettings(success, refresh);
		expect(repeated.formData.get('coverImageAction')).toBe('keep');
		expect((repeated.formData.get('coverImage') as File).size).toBe(0);

		const replacementInput = selectCover('replacement.png');
		await tick();
		const message = m.organization_admin_conversation_settings_invalid();
		await submitSettings({ type: 'failure', status: 400, data: { message } }, async () => {});
		await view.rerender({ form: { message } });
		expect(document.querySelector('input[type="file"]')).toBe(replacementInput);
		const preserved = new FormData(document.querySelector('form')!);
		expect(preserved.get('coverImageAction')).toBe('upload');
		expect((preserved.get('coverImage') as File).name).toBe('replacement.png');
	});

	it('handles error results locally and retains edits and replacement cover for a manual retry', async () => {
		const { toast } = await import('svelte-sonner');
		const data = initialData();
		data.conversation.coverImage = '/existing-cover.png';
		await render(Settings, {
			data,
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		const formElement = document.querySelector('form')!;
		await page
			.getByRole('textbox', { name: m.organization_admin_title_label(), exact: true })
			.fill('Unsaved title');
		await page
			.getByRole('textbox', { name: m.organization_admin_conversation_description_aria_label() })
			.fill('Unsaved description');
		await page
			.getByRole('switch', { name: m.organization_admin_authentication_require(), exact: true })
			.click();
		const input = selectCover('replacement.png');
		await tick();
		const refresh = vi.fn();
		const failed = await submitSettings(
			{ type: 'error', status: 500, error: { message: 'PRIVATE internal exception' } },
			refresh
		);
		expect(failed.update).not.toHaveBeenCalled();
		expect(failed.applyAction).not.toHaveBeenCalled();
		expect(refresh).not.toHaveBeenCalled();
		expect(toast.success).not.toHaveBeenCalled();
		expect(document.querySelector('form')).toBe(formElement);
		expect(document.querySelector('input[type="file"]')).toBe(input);
		expect(document.querySelector('fieldset')?.inert).toBe(false);
		await expect
			.element(page.getByRole('button', { name: m.organization_admin_save_changes() }))
			.toBeEnabled();
		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent(m.conversation_admin_settings_save_error());
		expect(document.body.textContent).not.toContain('PRIVATE internal exception');
		const retry = await submitSettings({ type: 'failure', status: 400, data: {} }, refresh);
		expect(retry.formData.get('title')).toBe('Unsaved title');
		expect(retry.formData.get('description')).toBe('Unsaved description');
		expect(retry.formData.get('authenticationRequired')).toBe('on');
		expect(retry.formData.get('coverImageAction')).toBe('upload');
		expect((retry.formData.get('coverImage') as File).name).toBe('replacement.png');
		expect(retry.applyAction).toHaveBeenCalledOnce();
		await expect.element(page.getByRole('alert')).not.toBeInTheDocument();
	});

	it('warns about a successful mutation with failed refresh without consuming or repeating the upload', async () => {
		const { toast } = await import('svelte-sonner');
		await render(Settings, {
			data: initialData(),
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		await page
			.getByRole('textbox', { name: m.organization_admin_title_label(), exact: true })
			.fill('Unconfirmed title');
		const input = selectCover('replacement.png');
		await tick();
		const refresh = vi.fn(async () => {
			throw new Error('PRIVATE refresh exception');
		});
		const saved = await submitSettings(
			{ type: 'success', status: 200, data: { success: true } },
			refresh
		);
		expect(saved.update).toHaveBeenCalledExactlyOnceWith({ reset: false });
		expect(refresh).toHaveBeenCalledOnce();
		expect(saved.applyAction).not.toHaveBeenCalled();
		expect(toast.success).not.toHaveBeenCalled();
		expect(document.querySelector('input[type="file"]')).toBe(input);
		const preserved = new FormData(document.querySelector('form')!);
		expect(preserved.get('title')).toBe('Unconfirmed title');
		expect(preserved.get('coverImageAction')).toBe('upload');
		expect((preserved.get('coverImage') as File).name).toBe('replacement.png');
		expect(document.querySelector('fieldset')?.inert).toBe(false);
		await expect
			.element(page.getByRole('button', { name: m.organization_admin_save_changes() }))
			.toBeEnabled();
		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent(
				'Settings may have been saved, but the latest settings could not be loaded. Your edits are still here. Check the saved settings before saving or uploading again.'
			);
		expect(document.body.textContent).not.toContain('PRIVATE refresh exception');
	});

	it('delegates redirects to the default update and releases the pending lock', async () => {
		await render(Settings, {
			data: initialData(),
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		const refresh = vi.fn();
		const redirected = await submitSettings(
			{ type: 'redirect', status: 303, location: '/destination' },
			refresh
		);
		expect(redirected.update).toHaveBeenCalledWith({ reset: false });
		expect(redirected.applyAction).toHaveBeenCalledOnce();
		expect(refresh).not.toHaveBeenCalled();
		expect(document.querySelector('fieldset')?.inert).toBe(false);
	});

	it('retains input and meaningful failure feedback without a success toast or refresh', async () => {
		const { toast } = await import('svelte-sonner');
		const data = initialData();
		const view = await render(Settings, {
			data,
			form: null,
			params: { organizationSlug: 'demo', conversationSlug: 'repeat-save' }
		});
		await page
			.getByRole('textbox', { name: m.organization_admin_title_label(), exact: true })
			.fill('Unsaved title');
		await page
			.getByRole('switch', { name: m.organization_admin_authentication_require(), exact: true })
			.click();
		const message = m.organization_admin_conversation_settings_invalid();
		const refresh = vi.fn();
		await submitSettings({ type: 'failure', status: 400, data: { message } }, refresh);
		await view.rerender({ form: { message } });
		expect(toast.success).not.toHaveBeenCalled();
		expect(refresh).not.toHaveBeenCalled();
		const preserved = new FormData(document.querySelector('form')!);
		expect(preserved.get('title')).toBe('Unsaved title');
		expect(preserved.get('authenticationRequired')).toBe('on');
		await expect.element(page.getByRole('alert')).toHaveTextContent(message);
	});
});
