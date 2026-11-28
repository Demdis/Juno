<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';
	import { Button } from '$lib/components/ui/button';
	import { Textarea } from '$lib/components/ui/textarea';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import { captureFeedbackScreenshot, describeFeedbackTarget } from '$lib/feedback/capture';
	import { feedbackMode } from '$lib/feedback/feedback-mode.svelte';
	import { FEEDBACK_BODY_MAX_LENGTH } from '$lib/feedback/schemas';
	import type { PlatformFeedbackContext } from '$lib/feedback/types';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import XIcon from '@lucide/svelte/icons/x';
	import { toast } from 'svelte-sonner';

	type Draft = {
		path: string;
		context: PlatformFeedbackContext;
		point: { x: number; y: number } | null;
		screenshot: File | null;
		previewUrl: string | null;
	};

	let mode = $state<'pick' | 'compose'>('pick');
	let hoverRect = $state<{ x: number; y: number; width: number; height: number } | null>(null);
	let draft = $state<Draft | null>(null);
	let body = $state('');
	let capturing = $state(false);
	let submitting = $state(false);
	let failed = $state('');

	const isOverlay = (target: EventTarget | null) =>
		target instanceof Element && Boolean(target.closest('[data-feedback-overlay]'));

	function targetAt(x: number, y: number) {
		const element = document.elementsFromPoint(x, y).find((item) => !isOverlay(item));
		return element?.closest('button,a,input,textarea,select,[role="button"]') ?? element ?? null;
	}

	function releaseDraft() {
		if (draft?.previewUrl) URL.revokeObjectURL(draft.previewUrl);
		draft = null;
	}

	function close() {
		if (submitting) return;
		if (body.trim() && !confirm(m.feedback_discard_confirm())) return;
		releaseDraft();
		body = '';
		feedbackMode.open = false;
	}

	async function startDraft(element: Element | null, point: { x: number; y: number } | null) {
		mode = 'compose';
		hoverRect = null;
		failed = '';
		const context: PlatformFeedbackContext = {
			capturedAt: new Date().toISOString(),
			viewport: {
				width: window.innerWidth,
				height: window.innerHeight,
				dpr: window.devicePixelRatio
			},
			scroll: { x: window.scrollX, y: window.scrollY },
			userAgent: navigator.userAgent.slice(0, 500),
			locale: getLocale(),
			target: element && point ? { ...describeFeedbackTarget(element), ...point } : null
		};
		draft = { path: page.url.pathname, context, point, screenshot: null, previewUrl: null };
		capturing = true;
		const current = draft;
		try {
			// Let the "capturing" state paint before the DOM is cloned.
			await tick();
			await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
			const screenshot = await captureFeedbackScreenshot(point);
			if (draft === current) {
				draft.screenshot = screenshot;
				draft.previewUrl = URL.createObjectURL(screenshot);
			}
		} catch {
			if (draft === current) failed = m.feedback_screenshot_failed();
		} finally {
			capturing = false;
		}
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		if (!draft || !body.trim() || submitting || capturing) return;
		submitting = true;
		failed = '';
		try {
			const form = new FormData();
			form.set('path', draft.path);
			form.set('body', body);
			form.set('context', JSON.stringify(draft.context));
			if (draft.screenshot) form.append('screenshot', draft.screenshot);
			const response = await fetch('/api/feedback', { method: 'POST', body: form });
			if (!response.ok) throw new Error('Feedback unavailable');
			toast.success(m.feedback_sent());
			releaseDraft();
			body = '';
			feedbackMode.open = false;
		} catch {
			failed = m.feedback_send_failed();
		} finally {
			submitting = false;
		}
	}

	function backToPicking() {
		releaseDraft();
		failed = '';
		mode = 'pick';
	}

	onMount(() => {
		const controller = new AbortController();
		const options = { capture: true, signal: controller.signal };
		document.addEventListener(
			'pointermove',
			(event) => {
				if (mode !== 'pick' || isOverlay(event.target)) {
					hoverRect = null;
					return;
				}
				const rect = targetAt(event.clientX, event.clientY)?.getBoundingClientRect();
				hoverRect = rect ? { x: rect.x, y: rect.y, width: rect.width, height: rect.height } : null;
			},
			options
		);
		document.addEventListener(
			'click',
			(event) => {
				if (mode !== 'pick' || isOverlay(event.target) || event.button !== 0) return;
				// Picking a spot must not also activate the link or button underneath.
				event.preventDefault();
				event.stopImmediatePropagation();
				const point = { x: event.clientX, y: event.clientY };
				void startDraft(targetAt(point.x, point.y), point);
			},
			options
		);
		document.addEventListener(
			'keydown',
			(event) => {
				if (event.key === 'Escape') close();
			},
			options
		);
		return () => {
			controller.abort();
			releaseDraft();
		};
	});
</script>

<div data-feedback-overlay class="pointer-events-none fixed inset-0 z-[1000]">
	{#if hoverRect}
		<div
			class="fixed rounded-sm bg-primary/5 outline-2 outline-primary"
			style:left={`${hoverRect.x}px`}
			style:top={`${hoverRect.y}px`}
			style:width={`${hoverRect.width}px`}
			style:height={`${hoverRect.height}px`}
		></div>
	{/if}

	{#if draft?.point}
		<div
			class="fixed size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-red-500 shadow"
			style:left={`${draft.point.x}px`}
			style:top={`${draft.point.y}px`}
		></div>
	{/if}

	{#if mode === 'pick'}
		<div
			class="pointer-events-auto fixed bottom-6 left-1/2 flex w-[min(36rem,calc(100vw-1.5rem))] -translate-x-1/2 flex-wrap items-center gap-2 rounded-2xl border bg-card p-2 pl-4 text-sm shadow-lg"
			role="toolbar"
			aria-label={m.feedback_toolbar_label()}
		>
			<span class="min-w-0 flex-1">{m.feedback_pick_hint()}</span>
			<Button size="sm" variant="ghost" onclick={() => void startDraft(null, null)}>
				{m.feedback_whole_page()}
			</Button>
			<Button size="icon-sm" variant="ghost" aria-label={m.feedback_close()} onclick={close}>
				<XIcon />
			</Button>
		</div>
	{:else if draft}
		<form
			class="pointer-events-auto fixed right-3 bottom-3 flex max-h-[calc(100vh-1.5rem)] w-[min(24rem,calc(100vw-1.5rem))] flex-col gap-3 overflow-y-auto rounded-2xl border bg-card p-4 shadow-xl"
			aria-label={m.feedback_form_title()}
			onsubmit={submit}
		>
			<div class="flex items-start justify-between gap-2">
				<div>
					<h2 class="font-medium">{m.feedback_form_title()}</h2>
					<p class="text-xs text-muted-foreground">
						{m.feedback_privacy()}
					</p>
				</div>
				<Button size="icon-sm" variant="ghost" aria-label={m.feedback_close()} onclick={close}>
					<XIcon />
				</Button>
			</div>
			{#if capturing}
				<div
					class="flex aspect-video items-center justify-center gap-2 rounded-lg border bg-muted text-xs text-muted-foreground"
					role="status"
				>
					<LoaderCircleIcon class="size-4 animate-spin" />{m.feedback_capturing()}
				</div>
			{:else if draft.previewUrl}
				<img src={draft.previewUrl} alt={m.feedback_screenshot_alt()} class="rounded-lg border" />
			{/if}
			<Textarea
				bind:value={body}
				autofocus
				rows={4}
				maxlength={FEEDBACK_BODY_MAX_LENGTH}
				aria-label={m.feedback_body_label()}
				placeholder={m.feedback_body_placeholder()}
				onkeydown={(event) => {
					if (event.key === 'Enter' && (event.metaKey || event.ctrlKey))
						event.currentTarget.form?.requestSubmit();
				}}
			/>
			{#if failed}<p class="text-xs text-destructive" role="alert">{failed}</p>{/if}
			<div class="flex justify-between gap-2">
				<Button type="button" variant="ghost" size="sm" onclick={backToPicking}>
					{m.feedback_pick_again()}
				</Button>
				<Button type="submit" size="sm" disabled={!body.trim() || submitting || capturing}>
					{#if submitting}<LoaderCircleIcon class="animate-spin" />{/if}{m.feedback_submit()}
				</Button>
			</div>
		</form>
	{/if}
</div>
