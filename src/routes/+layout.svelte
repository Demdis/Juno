<script lang="ts">
	import '@fontsource-variable/geist';
	import '@fontsource-variable/vollkorn';
	import { browser, dev } from '$app/environment';
	import { afterNavigate } from '$app/navigation';
	import { Toaster } from '$lib/components/ui/sonner';
	import { redactAmbassadorInvitationPath } from '$lib/ambassador-invitation';
	import { log } from 'evlog/client';
	import './layout.css';

	let { children } = $props();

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
{#if browser && dev}
	{#await import('$lib/dev/agentation.svelte') then { default: DevAgentation }}
		<DevAgentation />
	{/await}
{/if}
