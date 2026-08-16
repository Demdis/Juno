<script lang="ts">
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import { Button } from '$lib/components/ui/button';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';

	let {
		options,
		selected = $bindable(),
		name,
		label = 'Select an option'
	}: {
		options: ReadonlyArray<{ value: string; label: string; description?: string }>;
		selected: string;
		name: string;
		label?: string;
	} = $props();

	const selectedOption = $derived(options.find((option) => option.value === selected));
</script>

<input type="hidden" {name} value={selected} />

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				type="button"
				variant="outline"
				class="w-full justify-between px-3 font-normal"
				aria-label={label}
			>
				<span class="truncate">{selectedOption?.label ?? label}</span>
				<ChevronDownIcon class="size-4 text-muted-foreground" />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="min-w-[var(--bits-dropdown-menu-anchor-width)]">
		<DropdownMenu.RadioGroup bind:value={selected}>
			{#each options as option (option.value)}
				<DropdownMenu.RadioItem value={option.value} class="items-start">
					<span class="grid gap-0.5 pr-3">
						<span>{option.label}</span>
						{#if option.description}
							<span class="text-xs font-normal text-muted-foreground">{option.description}</span>
						{/if}
					</span>
				</DropdownMenu.RadioItem>
			{/each}
		</DropdownMenu.RadioGroup>
	</DropdownMenu.Content>
</DropdownMenu.Root>
