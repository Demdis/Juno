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
	// The fill is painted by a ::before layer so it can rise on hover while the button itself, and
	// with it the hover area, stays still. Moving the button made a pointer near its bottom edge
	// fall out of it, drop back, and flicker.
	const fillClass: Record<VotingActionColor, string> = {
		agree: 'before:bg-vote-agree',
		pass: 'before:bg-vote-pass',
		disagree: 'before:bg-vote-disagree',
		teal: 'before:bg-white',
		red: 'before:bg-vote-disagree',
		blue: 'before:bg-juno-purple-light',
		green: 'text-background before:bg-foreground',
		neutral: 'before:bg-card'
	};
	const liftClass = [
		'relative isolate bg-transparent hover:bg-transparent',
		"before:absolute before:inset-0 before:-z-10 before:rounded-[inherit] before:content-['']",
		'before:transition-[translate,box-shadow] before:duration-150 before:ease-out',
		'hover:before:-translate-y-[3px] hover:before:shadow-[0_3px_0_var(--demdis-black)]',
		'[&>span]:transition-[translate] [&>span]:duration-150 [&>span]:ease-out hover:[&>span]:-translate-y-[3px]',
		'motion-reduce:before:transition-none motion-reduce:[&>span]:transition-none',
		'motion-reduce:hover:before:translate-y-0 motion-reduce:hover:[&>span]:translate-y-0'
	].join(' ');
	const shellClass = $derived(
		displayedVariant === 'ghost'
			? 'bg-transparent hover:bg-card'
			: `${fillClass[displayedColor]} ${liftClass} ${selected ? 'ring-2 ring-foreground' : ''}`
	);
</script>

<!-- The voting shell owns its colors; generic outline styles override them in dark mode. -->
<Button
	size="lg"
	class={`group h-14 gap-2 rounded-full border-0 px-6 font-heading text-base font-bold text-foreground shadow-none transition-[color] duration-150 ease-out enabled:cursor-pointer motion-reduce:transition-none sm:h-16 sm:text-lg ${shellClass}`}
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
