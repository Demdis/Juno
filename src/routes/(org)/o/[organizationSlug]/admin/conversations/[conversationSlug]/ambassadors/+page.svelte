<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import { untrack } from 'svelte';
	import AmbassadorInvitationManager from '../ambassador-invitation-manager.svelte';
	import AmbassadorScoreboardSettings from '../ambassador-scoreboard-settings.svelte';
	import { getAmbassadorScoreboard } from '../ambassadors.remote';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const scoreboard = getAmbassadorScoreboard(
		untrack(() => ({
			organizationSlug: data.organization.slug,
			conversationSlug: data.conversation.slug
		}))
	);
</script>

<div class="mt-8 max-w-4xl">
	<header>
		<p class="text-sm font-medium text-muted-foreground">
			{m.conversation_ambassador_manage_eyebrow()}
		</p>
		<h2 class="mt-1 text-2xl font-semibold tracking-tight">
			{m.conversation_ambassador_manage_title()}
		</h2>
		<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
			{m.conversation_ambassador_manage_description()}
		</p>
	</header>

	<section class="mt-7 overflow-hidden rounded-xl border bg-background p-5 shadow-sm sm:p-6">
		<AmbassadorInvitationManager
			organizationSlug={data.organization.slug}
			conversationSlug={data.conversation.slug}
		/>
	</section>

	<section class="mt-6 overflow-hidden rounded-xl border bg-background p-5 shadow-sm sm:p-6">
		{#if scoreboard.current}
			<AmbassadorScoreboardSettings
				organizationSlug={data.organization.slug}
				conversationSlug={data.conversation.slug}
				initial={scoreboard.current}
			/>
		{/if}
	</section>
</div>
