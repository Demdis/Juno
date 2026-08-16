<script lang="ts">
	import { page } from '$app/state';
	import { assets, resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import LogInIcon from '@lucide/svelte/icons/log-in';

	type ConversationRouteError = App.Error & { code?: 'PRIVATE_CONVERSATION' };

	const routeError = $derived(page.error as ConversationRouteError | null);
	const isPrivateConversation = $derived(routeError?.code === 'PRIVATE_CONVERSATION');
	const signInHref = $derived(
		`${resolve('/auth/sign-in')}?redirectTo=${encodeURIComponent(page.url.pathname)}`
	);
	const logoBase = `${assets}/brand/logo`;
</script>

<svelte:head>
	<title
		>{isPrivateConversation
			? m.conversation_access_private_meta_title()
			: m.conversation_access_unavailable_meta_title()} · Juno</title
	>
</svelte:head>

{#if isPrivateConversation}
	<div class="flex min-h-screen flex-col bg-[#f7f7f5] text-foreground">
		<header class="mx-auto flex w-full max-w-6xl items-center px-5 py-6 sm:px-8 sm:py-8">
			<a
				href={resolve('/')}
				class="inline-flex outline-none focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4"
			>
				<img
					src={`${logoBase}/juno-logo-512.png`}
					srcset={`${logoBase}/juno-logo-512.png 512w, ${logoBase}/juno-logo-1024.png 1024w, ${logoBase}/juno-logo-2048.png 2048w`}
					sizes="8rem"
					alt="Juno"
					class="h-auto w-32"
				/>
			</a>
		</header>

		<main class="flex flex-1 items-center justify-center px-5 pb-20 sm:px-8 sm:pb-24">
			<section
				class="w-full max-w-2xl py-8 text-center"
				aria-labelledby="private-conversation-title"
			>
				<p class="mb-3 text-sm font-medium tracking-wide text-juno-blue-strong uppercase">
					{m.conversation_access_invitation_only()}
				</p>
				<h1
					id="private-conversation-title"
					class="max-w-2xl text-4xl leading-[1.08] tracking-[-0.025em] text-balance sm:text-6xl"
				>
					{m.conversation_access_private_title()}
				</h1>
				<p class="mx-auto mt-6 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
					{#if page.status === 401}
						{m.conversation_access_private_sign_in_description()}
					{:else}
						{m.conversation_access_private_denied_description()}
					{/if}
				</p>

				<div class="mt-9 flex flex-col justify-center gap-3 sm:flex-row sm:items-center">
					{#if page.status === 401}
						<Button href={signInHref} size="lg" class="w-full sm:w-auto">
							<LogInIcon data-icon="inline-start" />
							{m.conversation_access_sign_in()}
						</Button>
					{/if}
					<Button
						href={resolve('/')}
						variant={page.status === 401 ? 'ghost' : 'outline'}
						size="lg"
						class="w-full sm:w-auto"
					>
						<ArrowLeftIcon data-icon="inline-start" />
						{m.conversation_access_return()}
					</Button>
				</div>
			</section>
		</main>
	</div>
{:else}
	<main class="grid min-h-screen place-items-center bg-[#f7f7f5] px-5 py-12 text-foreground">
		<section class="w-full max-w-md rounded-2xl border bg-background p-8 shadow-low">
			<p class="text-sm font-medium text-muted-foreground">
				{m.conversation_access_error_status({ status: page.status })}
			</p>
			<h1 class="mt-2 text-3xl">{m.conversation_access_unavailable_title()}</h1>
			<p class="mt-4 leading-7 text-muted-foreground">
				{m.conversation_access_unavailable_description()}
			</p>
			<Button href={resolve('/')} variant="outline" class="mt-7">
				<ArrowLeftIcon data-icon="inline-start" />
				{m.conversation_access_return()}
			</Button>
		</section>
	</main>
{/if}
