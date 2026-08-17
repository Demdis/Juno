<script lang="ts" module>
	import type { ButtonVariant } from '$lib/components/ui/button';
	import type { VotingButtonIconId } from '$lib/conversation-voting/voting-buttons';

	export type VotingAction = 'agree' | 'disagree' | 'skip' | 'continue';
	export type VotingActionColor = 'teal' | 'red' | 'yellow' | 'neutral';
	export type VotingActionVariant = Extract<ButtonVariant, 'outline' | 'ghost'>;
</script>

<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import VotingButtonIcon from './voting-button-icon.svelte';

	let {
		action,
		color,
		icon,
		variant,
		selected = false,
		disabled = false,
		label,
		onclick
	}: {
		action: VotingAction;
		color?: VotingActionColor;
		icon?: VotingButtonIconId | null;
		variant?: VotingActionVariant;
		selected?: boolean;
		disabled?: boolean;
		label?: string;
		onclick?: () => void;
	} = $props();

	const displayedLabel = $derived(
		label ??
			(action === 'agree'
				? m.conversation_action_agree()
				: action === 'disagree'
					? m.conversation_action_disagree()
					: action === 'skip'
						? m.conversation_action_skip()
						: m.conversation_action_continue())
	);
	const displayedColor = $derived(
		color ??
			(action === 'agree'
				? 'teal'
				: action === 'disagree'
					? 'red'
					: action === 'continue'
						? 'yellow'
						: 'neutral')
	);
	const displayedIcon = $derived(
		icon === null
			? null
			: (icon ??
					(action === 'agree'
						? 'thumbs-up'
						: action === 'disagree'
							? 'thumbs-down'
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
		displayedColor === 'teal'
			? 'ring-success/25'
			: displayedColor === 'red'
				? 'ring-destructive/20'
				: displayedColor === 'yellow'
					? 'ring-juno-blue-strong/25'
					: 'ring-muted-foreground/20'
	);
	const shellClass = $derived(
		disabled
			? displayedVariant === 'ghost'
				? 'border-transparent bg-transparent text-muted-foreground'
				: 'border-border bg-muted text-muted-foreground'
			: displayedVariant === 'ghost'
				? `border-transparent bg-transparent enabled:hover:border-border enabled:hover:bg-transparent ${ghostColorClass} ${selected ? `ring-2 ${selectedRingClass}` : ''}`
				: displayedColor === 'teal'
					? `border-success/30 bg-success/10 text-success enabled:hover:bg-success/5 enabled:hover:text-success ${selected ? 'ring-2 ring-success/25' : ''}`
					: displayedColor === 'red'
						? `border-destructive/30 bg-destructive/10 text-destructive enabled:hover:bg-destructive/5 enabled:hover:text-destructive ${selected ? 'ring-2 ring-destructive/20' : ''}`
						: displayedColor === 'yellow'
							? `border-juno-blue-strong/70 bg-juno-blue-soft text-juno-blue-strong enabled:hover:border-juno-blue-strong enabled:hover:bg-juno-blue/45 enabled:hover:text-juno-blue-strong ${selected ? 'ring-2 ring-juno-blue-strong/25' : ''}`
							: `border-border bg-muted text-foreground enabled:hover:border-muted-foreground/40 enabled:hover:bg-muted/80 ${selected ? 'ring-2 ring-muted-foreground/20' : ''}`
	);

	const iconClass = $derived(
		disabled
			? 'bg-muted text-muted-foreground'
			: displayedColor === 'teal'
				? 'bg-success text-success-foreground group-hover:bg-success/90'
				: displayedColor === 'red'
					? 'bg-destructive text-destructive-foreground group-hover:bg-destructive/90'
					: displayedColor === 'yellow'
						? 'bg-juno-blue-strong text-white group-hover:bg-juno-blue-strong/90'
						: 'bg-background text-foreground'
	);
</script>

<Button
	variant={displayedVariant}
	size="lg"
	class={`group h-14 justify-start gap-0 rounded-full border-2 pr-[18px] sm:justify-center sm:gap-2 ${displayedIcon ? 'pl-2' : 'pl-[18px]'} text-sm font-bold shadow-none transition-colors duration-150 ease-out enabled:cursor-pointer motion-reduce:transition-none ${shellClass}`}
	{disabled}
	{onclick}
	aria-pressed={action === 'continue' ? undefined : selected}
	data-action={action}
	style={`view-transition-name: conversation-action-${action === 'skip' || action === 'continue' ? 'primary' : action}`}
>
	{#if displayedIcon}
		<span
			class={`flex size-10 items-center justify-center rounded-full transition-colors duration-150 ease-out motion-reduce:transition-none ${iconClass}`}
		>
			<VotingButtonIcon icon={displayedIcon} class="size-5 stroke-[2.5]" />
		</span>
	{/if}
	<span class="min-w-0 flex-1 text-center sm:flex-none">{displayedLabel}</span>
</Button>
