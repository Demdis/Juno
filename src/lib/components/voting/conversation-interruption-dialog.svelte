<script lang="ts">
	import type { ServerInterruption } from '$lib/conversation-voting/contracts';
	import { Button } from '$lib/components/ui/button';
	import { Dialog } from 'bits-ui';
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
</script>

<Dialog.Root open={true}>
	<Dialog.Portal>
		<Dialog.Overlay class="fixed inset-0 z-50 bg-black/35 backdrop-blur-xs" />
		<Dialog.Content
			data-slot="conversation-interruption-dialog"
			class="fixed top-1/2 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border bg-background p-6 shadow-xl outline-none"
		>
			<div
				class="mb-4 flex size-11 items-center justify-center rounded-full bg-[#fff5c7] text-[#655400]"
			>
				<ShieldAlertIcon class="size-5" />
			</div>
			<Dialog.Title class="text-xl font-semibold">{interruption.title}</Dialog.Title>
			<Dialog.Description class="mt-2 text-sm leading-6 text-muted-foreground">
				{interruption.message}
			</Dialog.Description>
			{#if interruption.retryAt}
				<p class="mt-3 text-xs text-muted-foreground">
					You can try again after <time datetime={interruption.retryAt}>{interruption.retryAt}</time
					>.
				</p>
			{/if}
			{#if error}
				<p class="mt-3 text-sm text-destructive" role="alert">{error}</p>
			{/if}
			<div class="mt-6 flex justify-end gap-3">
				{#if interruption.action === 'retry'}
					<Button variant="outline" disabled={pending} onclick={() => void onexit?.()}>Exit</Button>
					<Button disabled={pending} onclick={() => void onretry?.()}>
						{pending ? 'Checking…' : 'Try again'}
					</Button>
				{:else}
					<Button disabled={pending} onclick={() => void onexit?.()}>Exit conversation</Button>
				{/if}
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>
