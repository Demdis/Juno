<script lang="ts">
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';

	let {
		options,
		selected = $bindable(),
		name = 'languages'
	}: {
		options: ReadonlyArray<{ code: string; label: string }>;
		selected: string[];
		name?: string;
	} = $props();

	const selectedLabels = $derived(
		options.filter((language) => selected.includes(language.code)).map((language) => language.label)
	);
</script>

{#each selected as language (language)}
	<input type="hidden" {name} value={language} />
{/each}

<DropdownMenu.Root>
	<DropdownMenu.Trigger>
		{#snippet child({ props })}
			<Button
				{...props}
				type="button"
				variant="outline"
				class="w-full justify-between px-3 font-normal"
				aria-label={m.organization_admin_language_select_aria()}
			>
				<span class="truncate">
					{selectedLabels.length > 0
						? selectedLabels.join(', ')
						: m.organization_admin_language_select_placeholder()}
				</span>
				<ChevronDownIcon class="size-4 text-muted-foreground" />
			</Button>
		{/snippet}
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="start" class="min-w-[var(--bits-dropdown-menu-anchor-width)]">
		<DropdownMenu.Label>{m.organization_admin_language_select_available()}</DropdownMenu.Label>
		<DropdownMenu.Separator />
		<DropdownMenu.CheckboxGroup
			value={selected}
			onValueChange={(languages) => {
				if (languages.length > 0) selected = languages;
			}}
		>
			{#each options as language (language.code)}
				<DropdownMenu.CheckboxItem value={language.code} closeOnSelect={false}>
					{language.label}
				</DropdownMenu.CheckboxItem>
			{/each}
		</DropdownMenu.CheckboxGroup>
	</DropdownMenu.Content>
</DropdownMenu.Root>
