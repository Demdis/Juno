<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { MarkdownRenderer } from '$lib/components/markdown';
	import * as m from '$lib/paraglide/messages';
	import VotingActionButton from './voting-action-button.svelte';

	let {
		title,
		body,
		pending = false,
		disabled = false,
		onskip
	}: {
		title: string;
		body: string;
		pending?: boolean;
		disabled?: boolean;
		onskip?: () => void | Promise<void>;
	} = $props();

	const blocked = $derived(pending || disabled);
	const returnPath = $derived(`${page.url.pathname || '/'}${page.url.search}`);
	const signInHref = $derived(
		resolve(`/auth/sign-in?redirectTo=${encodeURIComponent(returnPath)}`)
	);
	const signUpHref = $derived(
		resolve(`/auth/sign-up?redirectTo=${encodeURIComponent(returnPath)}`)
	);
</script>

<div
	data-slot="sign-in-card"
	class="flex w-full flex-col gap-3 rounded-bubble rounded-bl-none bg-juno-purple p-2.5 sm:gap-4 sm:p-4"
	aria-busy={pending}
>
	<article class="w-full rounded-bubble-inner rounded-bl-none bg-card">
		<div class="flex flex-col gap-5 px-5 py-6 sm:px-10 sm:py-9">
			<p class="font-serif text-lg text-muted-foreground">
				{m.conversation_card_sign_in_eyebrow()}
			</p>
			<h2
				class="font-heading text-[1.5rem] leading-[1.2] font-bold tracking-[-0.015em] text-balance text-foreground sm:text-[2rem]"
			>
				{title}
			</h2>
			<MarkdownRenderer markdown={body} class="text-lg leading-relaxed text-foreground" />
		</div>
	</article>

	<div class="grid auto-cols-fr grid-flow-col gap-2 sm:gap-4 [&>*]:w-full [&>*]:px-3 sm:[&>*]:px-6">
		<VotingActionButton action="sign-in" color="teal" href={signInHref} disabled={blocked} />
		<VotingActionButton
			action="create-account"
			color="green"
			href={signUpHref}
			disabled={blocked}
		/>
		<VotingActionButton
			action="skip"
			color="neutral"
			disabled={blocked}
			onclick={() => void onskip?.()}
		/>
	</div>
</div>
