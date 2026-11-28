<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as Command from '$lib/components/ui/command';
	import * as Popover from '$lib/components/ui/popover';
	import { cn } from '$lib/utils';
	import CheckIcon from '@lucide/svelte/icons/check';
	import ChevronsUpDownIcon from '@lucide/svelte/icons/chevrons-up-down';
	import { tick } from 'svelte';

	type Option = { value: string; label: string };

	let {
		id,
		value = $bindable(''),
		options,
		placeholder,
		searchPlaceholder,
		emptyLabel,
		onValueChange
	}: {
		id: string;
		value: string;
		options: readonly Option[];
		placeholder: string;
		searchPlaceholder: string;
		emptyLabel: string;
		onValueChange?: () => void;
	} = $props();

	let open = $state(false);
	let triggerRef = $state<HTMLButtonElement | null>(null);
	const selectedLabel = $derived(
		options.find((option) => option.value === value)?.label ?? placeholder
	);

	const choose = (next: string) => {
		value = next;
		open = false;
		onValueChange?.();
		void tick().then(() => triggerRef?.focus());
	};
</script>

<Popover.Root bind:open>
	<Popover.Trigger bind:ref={triggerRef}>
		{#snippet child({ props })}
			<Button
				{...props}
				{id}
				type="button"
				variant="outline"
				role="combobox"
				aria-expanded={open}
				class="h-11 w-full justify-between px-3 font-normal"
			>
				<span class="truncate">{selectedLabel}</span>
				<ChevronsUpDownIcon class="size-4 shrink-0 text-muted-foreground" />
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content
		align="start"
		class="w-(--bits-popover-anchor-width) p-0"
		onCloseAutoFocus={(event) => event.preventDefault()}
	>
		<Command.Root label={placeholder}>
			<Command.Input placeholder={searchPlaceholder} />
			<Command.List>
				<Command.Empty>{emptyLabel}</Command.Empty>
				<Command.Group>
					{#each options as option (option.value)}
						<Command.Item
							value={`${option.label} ${option.value}`}
							keywords={[option.label, option.value]}
							onSelect={() => choose(option.value)}
						>
							<CheckIcon class={cn('size-4', value !== option.value && 'text-transparent')} />
							{option.label}
						</Command.Item>
					{/each}
				</Command.Group>
			</Command.List>
		</Command.Root>
	</Popover.Content>
</Popover.Root>
