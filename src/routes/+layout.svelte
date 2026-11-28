<script lang="ts">
	import '@fontsource-variable/geist';
	import '@fontsource-variable/sora';
	import '@fontsource-variable/vollkorn';
	import { afterNavigate, onNavigate } from '$app/navigation';
	import { page, updated } from '$app/state';
	import { shouldLoadNewVersion } from '$lib/live-query/version-navigation';
	import { onMount, type Component } from 'svelte';
	import { Toaster } from '$lib/components/ui/sonner';
	import FeedbackOverlay from '$lib/components/feedback/feedback-overlay.svelte';
	import { feedbackMode } from '$lib/feedback/feedback-mode.svelte';
	import { redactAmbassadorInvitationPath } from '$lib/ambassador-invitation';
	import { log } from 'evlog/client';
	import './layout.css';

	let { children } = $props();
	let DevAgentation = $state<Component>();
	const cleanPreview = $derived(
		page.url.pathname.startsWith('/__dev/components') &&
			['capture', 'presentation', 'section'].some((key) => page.url.searchParams.has(key))
	);

	onMount(() => {
		document.documentElement.dataset.hydrated = 'true';
		return () => delete document.documentElement.dataset.hydrated;
	});

	if (import.meta.env.DEV) {
		onMount(async () => {
			DevAgentation = (await import('$lib/dev/agentation.svelte')).default;
		});
	}

	// Run after beforeNavigate guards. Polling never interrupts an open form or a live session.
	onNavigate(({ from, to, type }) => {
		if (!to) return;
		if (
			!shouldLoadNewVersion({
				updated: updated.current,
				from: from?.url ?? null,
				to: to.url,
				type,
				shallow: false
			})
		)
			return;
		window.location.assign(to.url.href);
		// Keep the old page intact until the browser performs the requested full navigation.
		return new Promise<void>(() => {});
	});

	afterNavigate(({ to, type }) => {
		log.info({
			action: 'page_view',
			path: redactAmbassadorInvitationPath(to?.url.pathname ?? location.pathname),
			navigation: type
		});
	});
</script>

<svelte:head>
	<meta name="description" content="Juno participant voting platform" />
</svelte:head>

{@render children()}
<Toaster />
{#if feedbackMode.open}
	<FeedbackOverlay />
{/if}
{#if DevAgentation && !cleanPreview}
	<DevAgentation />
{/if}
