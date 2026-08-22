<script lang="ts">
	import '@fontsource-variable/geist';
	import '@fontsource-variable/vollkorn';
	import { afterNavigate } from '$app/navigation';
	import { onMount, type Component } from 'svelte';
	import { Toaster } from '$lib/components/ui/sonner';
	import { redactAmbassadorInvitationPath } from '$lib/ambassador-invitation';
	import { log } from 'evlog/client';
	import './layout.css';

	let { children } = $props();
	let DevAgentation = $state<Component>();

	if (import.meta.env.DEV) {
		onMount(async () => {
			DevAgentation = (await import('$lib/dev/agentation.svelte')).default;
		});
	}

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
{#if DevAgentation}
	<DevAgentation />
{/if}
