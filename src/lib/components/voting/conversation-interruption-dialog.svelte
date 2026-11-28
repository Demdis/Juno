<script lang="ts">
	import type { ServerInterruption } from '$lib/conversation-voting/contracts';
	import * as m from '$lib/paraglide/messages';
	import { Button } from '$lib/components/ui/button';
	import { Dialog } from 'bits-ui';
	import { onMount } from 'svelte';
	import ShieldAlertIcon from '@lucide/svelte/icons/shield-alert';

	let {
		interruption,
		pending = false,
		error,
		onretry,
		onexit
	}: {
		interruption: ServerInterruption;
		pending?: boolean;
		error?: string;
		onretry?: () => void | Promise<void>;
		onexit?: () => void | Promise<void>;
	} = $props();

	let timerInitialized = $state(false);
	let remainingMilliseconds = $state(0);
	let remainingSeconds = $derived(Math.max(0, Math.ceil(remainingMilliseconds / 1_000)));
	let retryEnabled = $derived(
		!interruption.retryAt || (timerInitialized && remainingMilliseconds <= 0)
	);
	const interruptionTitle = $derived(
		interruption.reason === 'spam-protection'
			? m.conversation_interruption_paused_title()
			: interruption.title
	);
	const interruptionMessage = $derived(
		interruption.reason === 'spam-protection'
			? m.conversation_interruption_spam_message()
			: interruption.message
	);

	function updateRemainingTime() {
		remainingMilliseconds = interruption.retryAt
			? Math.max(0, Date.parse(interruption.retryAt) - Date.now())
			: 0;
	}

	onMount(() => {
		updateRemainingTime();
		timerInitialized = true;
		const interval = window.setInterval(updateRemainingTime, 250);
		return () => window.clearInterval(interval);
	});
</script>

<Dialog.Root open={true}>
	<Dialog.Portal>
		<Dialog.Overlay
			data-slot="conversation-interruption-overlay"
			class="fixed inset-0 z-50 bg-foreground/35 backdrop-blur-xs"
		/>
		<Dialog.Content
			data-slot="conversation-interruption-dialog"
			class="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border bg-background p-6 shadow-xl outline-none"
			onEscapeKeydown={(event) => event.preventDefault()}
			onInteractOutside={(event) => event.preventDefault()}
		>
			<div
				class="mb-4 flex size-11 items-center justify-center rounded-full bg-accent text-accent-foreground"
			>
				<ShieldAlertIcon class="size-5" />
			</div>
			<Dialog.Title class="text-xl font-semibold">{interruptionTitle}</Dialog.Title>
			<Dialog.Description class="mt-2 text-sm leading-6 text-muted-foreground">
				{interruptionMessage}
			</Dialog.Description>
			{#if error}
				<p class="mt-3 text-sm text-destructive" role="alert">{error}</p>
			{/if}
			<div class="mt-6 flex justify-end gap-3">
				{#if interruption.action === 'retry'}
					<Button disabled={pending || !retryEnabled} onclick={() => void onretry?.()}>
						{pending
							? m.conversation_action_checking()
							: retryEnabled
								? m.conversation_action_continue()
								: timerInitialized
									? m.conversation_action_continue_in({ seconds: remainingSeconds })
									: m.conversation_action_please_wait()}
					</Button>
				{:else}
					<Button disabled={pending} onclick={() => void onexit?.()}>
						{m.conversation_action_exit()}
					</Button>
				{/if}
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
