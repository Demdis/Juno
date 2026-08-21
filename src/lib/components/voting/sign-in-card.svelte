<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';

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
	class="flex w-full max-w-[600px] flex-col items-center gap-7"
	aria-busy={pending}
>
	<article
		class="w-full rounded-[28px] border border-border bg-card shadow-[0_18px_45px_#00000014]"
	>
		<div class="flex flex-col gap-4 px-5 pt-[30px] pb-7 sm:px-[34px]">
			<p class="text-xs leading-3 font-bold tracking-[0.12em] text-muted-foreground uppercase">
				{m.conversation_card_sign_in_eyebrow()}
			</p>
			<h2 class="text-[26px] leading-[34px] font-normal tracking-[-0.008em] text-foreground">
				{title}
			</h2>
			<p class="whitespace-pre-line text-[15px] leading-6 text-muted-foreground">{body}</p>
		</div>
	</article>

	<div class="flex w-full flex-col justify-center gap-3 sm:flex-row">
		<Button size="lg" href={blocked ? undefined : signInHref} disabled={blocked}>
			{m.conversation_card_sign_in_action()}
		</Button>
		<Button size="lg" variant="outline" href={blocked ? undefined : signUpHref} disabled={blocked}>
			{m.conversation_card_create_account_action()}
		</Button>
		<Button size="lg" variant="ghost" disabled={blocked} onclick={() => void onskip?.()}>
			{m.conversation_action_skip()}
		</Button>
	</div>
</div>
