<script lang="ts" module>
	import type { ButtonVariant } from '$lib/components/ui/button';
	import type { VotingActionIconId } from './voting-button-icon.svelte';

	export type VotingAction =
		'agree' | 'disagree' | 'skip' | 'continue' | 'sign-in' | 'create-account';
	export type VotingActionColor = 'teal' | 'red' | 'blue' | 'green' | 'neutral';
	export type VotingActionVariant = Extract<ButtonVariant, 'outline' | 'ghost'>;
</script>

<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import VotingButtonIcon from './voting-button-icon.svelte';

	let {
		action,
		color = 'neutral',
		icon,
		variant,
		href,
		selected = false,
		disabled = false,
		label,
		primaryTransition = true,
		onclick
	}: {
		action: VotingAction;
		color?: VotingActionColor;
		icon?: VotingActionIconId | null;
		variant?: VotingActionVariant;
		href?: string;
		selected?: boolean;
		disabled?: boolean;
		label?: string;
		/** Skip and Continue share the primary transition slot; set false on the one that yields it. */
		primaryTransition?: boolean;
		onclick?: () => void;
	} = $props();

	// View-transition names must be unique on the page, so only one primary action may claim it.
	const transitionName = $derived(
		action === 'skip' || action === 'continue'
			? primaryTransition
				? 'conversation-action-primary'
				: undefined
			: `conversation-action-${action}`
	);

	const displayedLabel = $derived(
		label ??
			(action === 'agree'
				? m.conversation_action_agree()
				: action === 'disagree'
					? m.conversation_action_disagree()
					: action === 'skip'
						? m.conversation_action_skip()
						: action === 'sign-in'
							? m.conversation_card_sign_in_action()
							: action === 'create-account'
								? m.conversation_card_create_account_action()
								: m.conversation_action_continue())
	);
	const displayedColor = $derived(color);
	const displayedIcon = $derived(
		icon === null
			? null
			: (icon ??
					(action === 'agree'
						? 'thumbs-up'
						: action === 'disagree'
							? 'thumbs-down'
							: action === 'sign-in'
								? 'sign-in'
								: action === 'create-account'
									? 'user-plus'
									: 'arrow-right'))
	);
	const displayedVariant = $derived(variant ?? (action === 'skip' ? 'ghost' : 'outline'));
	const ghostColorClass = $derived(
		displayedColor === 'teal'
			? 'text-success'
			: displayedColor === 'red'
				? 'text-destructive'
				: 'text-foreground'
	);
	const selectedRingClass = $derived(
		displayedColor === 'teal' || displayedColor === 'green'
			? 'ring-success/25'
			: displayedColor === 'red'
				? 'ring-destructive/20'
				: displayedColor === 'blue'
					? 'ring-juno-blue-strong/25'
					: 'ring-muted-foreground/20'
	);
	const shellClass = $derived(
		disabled
			? displayedVariant === 'ghost'
				? 'border-transparent bg-transparent text-muted-foreground'
				: 'border-border bg-muted text-muted-foreground'
			: displayedVariant === 'ghost'
				? `border-transparent bg-transparent hover:border-border hover:bg-transparent ${ghostColorClass} ${selected ? `ring-2 ${selectedRingClass}` : ''}`
				: displayedColor === 'green'
					? `border-primary bg-primary text-primary-foreground hover:border-success hover:bg-success hover:text-success-foreground ${selected ? 'ring-2 ring-success/25' : ''}`
					: displayedColor === 'teal'
						? `border-success/30 bg-success/10 text-success hover:border-success/50 hover:bg-success/20 hover:text-success ${selected ? 'ring-2 ring-success/25' : ''}`
						: displayedColor === 'red'
							? `border-destructive/30 bg-destructive/10 text-destructive hover:border-destructive/50 hover:bg-destructive/20 hover:text-destructive ${selected ? 'ring-2 ring-destructive/20' : ''}`
							: displayedColor === 'blue'
								? `border-juno-blue-strong/70 bg-juno-blue-soft text-juno-blue-strong hover:border-juno-blue-strong-hover hover:bg-juno-blue-soft-hover hover:text-juno-blue-strong-hover ${selected ? 'ring-2 ring-juno-blue-strong/25' : ''}`
								: `border-border bg-muted text-foreground hover:border-muted-foreground/40 hover:bg-muted/80 ${selected ? 'ring-2 ring-muted-foreground/20' : ''}`
	);

	const iconClass = $derived(
		disabled
			? 'bg-muted text-muted-foreground'
			: displayedColor === 'green'
				? 'bg-background text-primary group-hover:bg-primary-foreground'
				: displayedColor === 'teal'
					? 'bg-success text-success-foreground group-hover:bg-success/90'
					: displayedColor === 'red'
						? 'bg-destructive text-destructive-foreground group-hover:bg-destructive/90'
						: displayedColor === 'blue'
							? 'bg-juno-blue-strong text-white group-hover:bg-juno-blue-strong-hover'
							: 'bg-background text-foreground'
	);
</script>

<!-- The voting shell owns its colors; generic outline styles override them in dark mode. -->
<Button
	size="lg"
	class={`group h-14 justify-start gap-2 rounded-full border-2 pr-[18px] sm:justify-center ${displayedIcon ? 'pl-2' : 'pl-[18px]'} text-sm font-bold shadow-none transition-colors duration-150 ease-out enabled:cursor-pointer motion-reduce:transition-none ${shellClass}`}
	{disabled}
	{href}
	{onclick}
	aria-pressed={action === 'agree' || action === 'disagree' || action === 'skip'
		? selected
		: undefined}
	data-action={action}
	data-primary-action={transitionName === 'conversation-action-primary' ? '' : undefined}
	style={transitionName ? `view-transition-name: ${transitionName}` : undefined}
>
	{#if displayedIcon}
		<span
			class={`flex size-10 items-center justify-center rounded-full transition-colors duration-150 ease-out motion-reduce:transition-none ${iconClass}`}
			data-testid={`${action}-action-icon`}
		>
			<VotingButtonIcon icon={displayedIcon} class="size-5 stroke-[2.5]" />
		</span>
	{/if}
	<span class="min-w-0 flex-1 text-center sm:flex-none">{displayedLabel}</span>
</Button>
