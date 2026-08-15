<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import ArrowRightIcon from '@lucide/svelte/icons/arrow-right';
	import CheckIcon from '@lucide/svelte/icons/check';
	import SkipForwardIcon from '@lucide/svelte/icons/skip-forward';
	import XIcon from '@lucide/svelte/icons/x';

	let {
		action,
		selected = false,
		disabled = false,
		label,
		onclick
	}: {
		action: 'agree' | 'disagree' | 'skip' | 'continue';
		selected?: boolean;
		disabled?: boolean;
		label?: string;
		onclick?: () => void;
	} = $props();

	const displayedLabel = $derived(
		label ??
			(action === 'agree'
				? 'Agree'
				: action === 'disagree'
					? 'Disagree'
					: action === 'skip'
						? 'Skip'
						: 'Continue')
	);
	const shellClass = $derived(
		disabled
			? 'border-[#dadada] bg-[#f2f2f2] text-[#989898]'
			: action === 'agree'
				? `border-[#9ed3ce] bg-[#e8f6f4] text-[#0c8383] enabled:hover:border-[#86c8c2] enabled:hover:bg-[#ddf1ef] enabled:hover:text-[#087575] ${selected ? 'ring-2 ring-[#0c9c9c]/25' : ''}`
				: action === 'disagree'
					? `border-[#e3b1b1] bg-[#fcecec] text-[#bb3636] enabled:hover:border-[#d99e9e] enabled:hover:bg-[#f9dfdf] enabled:hover:text-[#a92e2e] ${selected ? 'ring-2 ring-[#bb3636]/20' : ''}`
					: action === 'continue'
						? 'border-[#e3ca3d] bg-[#fff7cf] text-foreground enabled:hover:border-[#d9bd24] enabled:hover:bg-[#fff1ad]'
						: `border-[#d1d1d1] bg-[#f0f0f0] text-[#2c2c2c] enabled:hover:border-[#bfbfbf] enabled:hover:bg-[#e7e7e7] ${selected ? 'ring-2 ring-[#6b6b6b]/20' : ''}`
	);
	const iconClass = $derived(
		disabled
			? 'bg-[#ddd] text-[#999]'
			: action === 'agree'
				? 'bg-[#0c9c9c] text-white group-hover:bg-[#087f7f]'
				: action === 'disagree'
					? 'bg-[#bb3636] text-white group-hover:bg-[#a92e2e]'
					: action === 'continue'
						? 'bg-[#f2cb05] text-black group-hover:bg-[#dfb900]'
						: 'bg-background text-[#2c2c2c] group-hover:bg-[#2c2c2c] group-hover:text-white'
	);
</script>

<Button
	variant="outline"
	size="lg"
	class={`group h-14 rounded-full pr-[18px] pl-2 text-sm font-bold shadow-none transition-colors duration-150 ease-out enabled:cursor-pointer motion-reduce:transition-none ${shellClass}`}
	{disabled}
	{onclick}
	aria-pressed={action === 'continue' ? undefined : selected}
	data-action={action}
	style={`view-transition-name: conversation-action-${action}`}
>
	<span
		class={`flex size-10 items-center justify-center rounded-full transition-colors duration-150 ease-out motion-reduce:transition-none ${iconClass}`}
	>
		{#if action === 'agree'}
			<CheckIcon class="size-5 stroke-[2.5]" />
		{:else if action === 'disagree'}
			<XIcon class="size-5 stroke-[2.5]" />
		{:else if action === 'skip'}
			<SkipForwardIcon class="size-5" />
		{:else}
			<ArrowRightIcon class="size-5 stroke-[2.3]" />
		{/if}
	</span>
	{displayedLabel}
</Button>
