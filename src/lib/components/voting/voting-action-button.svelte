<script lang="ts" module>
	import type { ButtonVariant } from '$lib/components/ui/button';
	import type { VotingActionIconId } from './voting-button-icon.svelte';

	export type VotingAction =
		'agree' | 'disagree' | 'skip' | 'continue' | 'sign-in' | 'create-account';
	/** `agree`, `pass`, and `disagree` are the filled vote colours; `green` is the primary action. */
	export type VotingActionColor =
		'agree' | 'pass' | 'disagree' | 'teal' | 'red' | 'blue' | 'green' | 'neutral';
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
						? 'check'
						: action === 'disagree'
							? 'x'
							: action === 'skip'
								? 'minus'
								: action === 'sign-in'
									? 'sign-in'
									: action === 'create-account'
										? 'user-plus'
										: 'arrow-right'))
	);
	const displayedVariant = $derived(variant ?? 'outline');
	// Every colour keeps black text: white text fails contrast on the brand's light fills.
	const fillClass: Record<VotingActionColor, string> = {
		agree: 'bg-vote-agree hover:brightness-95',
		pass: 'bg-vote-pass hover:brightness-95',
		disagree: 'bg-vote-disagree hover:brightness-95',
		teal: 'bg-white hover:bg-juno-purple-light',
		red: 'bg-vote-disagree hover:brightness-95',
		blue: 'bg-juno-purple-light hover:brightness-95',
		green: 'bg-foreground text-background hover:bg-foreground/85',
		neutral: 'bg-card hover:bg-juno-purple-light'
	};
	const shellClass = $derived(
		displayedVariant === 'ghost'
			? 'bg-transparent hover:bg-card'
			: `${fillClass[displayedColor]} ${selected ? 'ring-2 ring-foreground' : ''}`
	);
</script>

<!-- The voting shell owns its colors; generic outline styles override them in dark mode. -->
<Button
	size="lg"
	class={`group h-14 gap-2 rounded-full border-0 px-6 font-heading text-base font-bold text-foreground shadow-none transition-[background-color,color,filter] duration-150 ease-out enabled:cursor-pointer motion-reduce:transition-none sm:h-16 sm:text-lg ${shellClass}`}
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
		<span class="hidden items-center sm:flex" data-testid={`${action}-action-icon`}>
			<VotingButtonIcon icon={displayedIcon} class="size-5 stroke-[2.5] sm:size-6" />
		</span>
	{/if}
	<span class="min-w-0 truncate">{displayedLabel}</span>
</Button>
