<script lang="ts">
	import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
	import GlobeIcon from '@lucide/svelte/icons/globe';
	import LoaderCircleIcon from '@lucide/svelte/icons/loader-circle';
	import MessageSquareWarningIcon from '@lucide/svelte/icons/message-square-warning';
	import SettingsIcon from '@lucide/svelte/icons/settings';
	import { openFeedback } from '$lib/feedback/feedback-mode.svelte';
	import { Button } from '$lib/components/ui/button';
	import * as DropdownMenu from '$lib/components/ui/dropdown-menu';
	import * as m from '$lib/paraglide/messages';

	let {
		languages,
		currentLanguage,
		administrationHref = null,
		feedbackEnabled = false,
		disabled = false,
		onchange
	}: {
		languages: ReadonlyArray<{ code: string; label: string }>;
		currentLanguage: string;
		administrationHref?: string | null;
		/** Signed-in, non-anonymous viewers may send testing-phase feedback. */
		feedbackEnabled?: boolean;
		disabled?: boolean;
		onchange: (language: string) => Promise<void>;
	} = $props();

	let pending = $state(false);
	let error = $state<string | null>(null);
	const currentLabel = $derived(
		languages.find((language) => language.code === currentLanguage)?.label ?? currentLanguage
	);

	async function choose(language: string) {
		if (disabled || pending || language === currentLanguage) return;
		pending = true;
		error = null;
		try {
			await onchange(language);
		} catch {
			error = m.conversation_language_selector_error();
		} finally {
			pending = false;
		}
	}
</script>

<div data-slot="voting-language-selector" class="relative">
	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					type="button"
					variant="outline"
					size="sm"
					shape="pill"
					class="border-0 bg-juno-purple-light font-semibold shadow-none hover:bg-juno-purple"
					disabled={disabled || pending}
					aria-label={m.conversation_language_selector_label({ language: currentLabel })}
				>
					<GlobeIcon data-icon="inline-start" />
					<span>{currentLabel}</span>
					{#if pending}
						<LoaderCircleIcon class="animate-spin" data-icon="inline-end" />
					{:else}
						<ChevronDownIcon data-icon="inline-end" />
					{/if}
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="end" class="min-w-44">
			<DropdownMenu.Label>{m.conversation_language_selector_menu()}</DropdownMenu.Label>
			<DropdownMenu.Separator />
			<DropdownMenu.RadioGroup value={currentLanguage}>
				{#each languages as language (language.code)}
					<DropdownMenu.RadioItem
						value={language.code}
						disabled={disabled || pending}
						onclick={() => void choose(language.code)}
					>
						<span lang={language.code}>{language.label}</span>
					</DropdownMenu.RadioItem>
				{/each}
			</DropdownMenu.RadioGroup>
			{#if administrationHref || feedbackEnabled}
				<DropdownMenu.Separator />
			{/if}
			{#if feedbackEnabled}
				<DropdownMenu.Item onSelect={openFeedback}>
					<MessageSquareWarningIcon />{m.feedback_menu_send()}
				</DropdownMenu.Item>
			{/if}
			{#if administrationHref}
				<DropdownMenu.Item>
					{#snippet child({ props })}
						<!-- administrationHref is a fully resolved, server-owned pathname. -->
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
						<a {...props} href={administrationHref}>
							<SettingsIcon />
							{m.conversation_language_selector_admin_open()}
						</a>
					{/snippet}
				</DropdownMenu.Item>
			{/if}
		</DropdownMenu.Content>
	</DropdownMenu.Root>

	{#if error}
		<p
			class="absolute top-full right-0 mt-2 w-64 rounded-lg border border-destructive/30 bg-card px-3 py-2 text-xs leading-5 text-destructive shadow-md"
			role="alert"
		>
			{error}
		</p>
	{/if}
</div>
