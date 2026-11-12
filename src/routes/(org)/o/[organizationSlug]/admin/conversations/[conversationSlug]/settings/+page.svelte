<script lang="ts">
	import { enhance } from '$app/forms';
	import ConversationLanguageSelect from '$lib/components/conversation-language-select.svelte';
	import CoverImageUpload from '$lib/components/cover-image-upload.svelte';
	import FormSelect from '$lib/components/form-select.svelte';
	import { MarkdownEditor } from '$lib/components/markdown';
	import VotingActionButton from '$lib/components/voting/voting-action-button.svelte';
	import { votingButtonIconOptions } from '$lib/components/voting/voting-button-icons';
	import {
		defaultVotingButtonIcons,
		type VotingButtonIconId,
		type VotingButtonIcons,
		type VotingButtonLabels,
		votingButtonActions
	} from '$lib/conversation-voting/voting-buttons';
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import { Input } from '$lib/components/ui/input';
	import { Switch } from '$lib/components/ui/switch';
	import { Textarea } from '$lib/components/ui/textarea';
	import { onDestroy, tick, untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import type { SubmitFunction } from '@sveltejs/kit';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();

	let saving = $state(false);
	let saveError = $state('');
	let savedCoverVersion = $state(0);
	// Ephemeral intent, not rendered state. Keep listening through Kit's async update,
	// whose BODY focus reset must not erase the last deliberately focused outside control.
	let pendingFocus: { form: HTMLFormElement; outside: HTMLElement | null } | null = null;
	onDestroy(() => {
		pendingFocus = null;
	});
	function trackPendingFocus(event: FocusEvent) {
		const target = event.target;
		if (!pendingFocus || !(target instanceof HTMLElement)) return;
		const document = pendingFocus.form.ownerDocument;
		if (
			target !== document.body &&
			target !== document.documentElement &&
			!pendingFocus.form.contains(target)
		) {
			pendingFocus.outside = target;
		}
	}
	const saveSettings: SubmitFunction = ({ cancel, formElement }) => {
		if (saving) {
			cancel();
			return;
		}
		const activeElement = formElement.ownerDocument.activeElement;
		const previousFocus =
			activeElement instanceof HTMLElement && formElement.contains(activeElement)
				? activeElement
				: null;
		const focusIntent = {
			form: formElement,
			outside:
				activeElement instanceof HTMLElement &&
				activeElement !== formElement.ownerDocument.body &&
				activeElement !== formElement.ownerDocument.documentElement &&
				!formElement.contains(activeElement)
					? activeElement
					: null
		};
		pendingFocus = focusIntent;
		const focusedCover = previousFocus?.closest('[data-slot="cover-image-upload"]');
		let consumedCover = false;
		// FormData has already been captured. Lock all controls, including rich-text editors,
		// until canonical reconciliation finishes so a late response cannot discard newer edits.
		saving = true;
		saveError = '';
		return async ({ result, update }) => {
			try {
				// SvelteKit's update applies error results by navigating to the error page.
				// Keep this form mounted instead, including its selected file and cover intent.
				if (result.type === 'error') {
					saveError = m.conversation_admin_settings_save_error();
					return;
				}
				await update({ reset: false });
				if (result.type === 'success' && result.data?.success) {
					await tick();
					applySavedSettings();
					// Only the uploader remounts: consume the successful file/delete intent while
					// retaining every editor and all failure-state input on unsuccessful saves.
					savedCoverVersion += 1;
					consumedCover = true;
					toast.success(m.organization_admin_settings_saved());
				}
			} catch {
				// A successful mutation can precede a failed canonical reload. Do not consume
				// the file, claim success, or automatically repeat the mutation/upload.
				saveError =
					result.type === 'success'
						? m.conversation_admin_settings_refresh_uncertain()
						: m.conversation_admin_settings_update_error();
			} finally {
				saving = false;
				await tick();
				const document = formElement.ownerDocument;
				const currentIntent = pendingFocus === focusIntent;
				if (currentIntent) pendingFocus = null;
				// Only recover cleared focus. Never override another focused control, a
				// disconnected outside intent, or a page that has unmounted during update.
				if (
					currentIntent &&
					formElement.isConnected &&
					(!document.activeElement ||
						document.activeElement === document.body ||
						document.activeElement === document.documentElement)
				) {
					if (focusIntent.outside) {
						if (focusIntent.outside.isConnected) {
							focusIntent.outside.focus({ preventScroll: true });
						}
					} else if (previousFocus?.isConnected && formElement.contains(previousFocus)) {
						previousFocus.focus({ preventScroll: true });
					} else if (consumedCover && focusedCover && !focusedCover.isConnected) {
						formElement
							.querySelector<HTMLButtonElement>('button[type="submit"]')
							?.focus({ preventScroll: true });
					}
				}
			}
		};
	};
	let selectedLanguages = $state<string[]>(
		untrack(() => [data.conversation.defaultLanguage, ...data.conversation.additionalLanguages])
	);
	let title = $state(untrack(() => data.conversation.title));
	let authenticationRequired = $state(untrack(() => data.conversation.authenticationRequired));
	let participantStatementsEnabled = $state(
		untrack(() => data.conversation.participantStatementsEnabled)
	);
	let pendingStatementsVisible = $state(untrack(() => data.conversation.pendingStatementsVisible));
	let butterflyEnabled = $state(untrack(() => data.conversation.butterflyEnabled));
	let selectedAccessMode = $state(untrack(() => data.conversation.accessMode));
	let description = $state(untrack(() => data.conversation.description ?? ''));
	let votingContent = $state<Record<string, { headerMarkdown: string; footerMarkdown: string }>>(
		untrack(() =>
			Object.fromEntries(
				data.languageOptions.map(({ code }) => [
					code,
					{
						headerMarkdown: data.conversation.votingContent[code]?.headerMarkdown ?? '',
						footerMarkdown: data.conversation.votingContent[code]?.footerMarkdown ?? ''
					}
				])
			)
		)
	);
	let reportContent = $state<Record<string, { headerMarkdown: string }>>(
		untrack(() =>
			Object.fromEntries(
				data.languageOptions.map(({ code }) => [
					code,
					{ headerMarkdown: data.conversation.reportContent[code]?.headerMarkdown ?? '' }
				])
			)
		)
	);
	let contentEditorLanguage = $state(untrack(() => data.conversation.defaultLanguage));
	const activeContentLanguage = $derived(
		selectedLanguages.includes(contentEditorLanguage) ? contentEditorLanguage : selectedLanguages[0]
	);
	const initialVotingButtons = untrack(() => data.conversation.votingButtons);
	const languageOptions = untrack(() => data.languageOptions);
	let votingButtonsEnabled = $state(initialVotingButtons !== null);
	let votingButtonIcons = $state<VotingButtonIcons>({
		...(initialVotingButtons?.icons ?? defaultVotingButtonIcons)
	});
	let votingButtonLabels = $state<Record<string, VotingButtonLabels>>(
		Object.fromEntries(
			languageOptions.map((language) => [
				language.code,
				{
					disagree: initialVotingButtons?.translations[language.code]?.disagree ?? '',
					skip: initialVotingButtons?.translations[language.code]?.skip ?? '',
					agree: initialVotingButtons?.translations[language.code]?.agree ?? ''
				}
			])
		)
	);
	let previewLanguage = $state(untrack(() => data.conversation.defaultLanguage));
	const configuredVotingButtonLanguages = $derived(
		selectedLanguages.filter((language) =>
			votingButtonActions.every((action) => votingButtonLabels[language]?.[action]?.trim())
		)
	);
	const hasCustomVotingButtonLabels = $derived(
		selectedLanguages.some((language) =>
			votingButtonActions.some((action) => votingButtonLabels[language]?.[action]?.trim())
		)
	);
	const missingVotingButtonLanguages = $derived(
		hasCustomVotingButtonLabels
			? selectedLanguages.filter((language) => !configuredVotingButtonLanguages.includes(language))
			: []
	);
	const previewLanguageCode = $derived(
		selectedLanguages.includes(previewLanguage) ? previewLanguage : selectedLanguages[0]
	);
	const previewLabels = $derived(votingButtonLabels[previewLanguageCode]);
	const actionLabels = $derived({
		disagree: m.conversation_action_disagree(),
		skip: m.conversation_action_skip(),
		agree: m.conversation_action_agree()
	});
	const defaultPreviewLabels = $derived({
		disagree: m.conversation_action_disagree(),
		skip: m.conversation_action_pass(),
		agree: m.conversation_action_agree()
	});
	const votingButtonIconLabels: Record<VotingButtonIconId, () => string> = {
		'thumbs-down': m.conversation_admin_voting_buttons_icon_thumbs_down,
		'thumbs-up': m.conversation_admin_voting_buttons_icon_thumbs_up,
		x: m.conversation_admin_voting_buttons_icon_cross,
		'arrow-right': m.conversation_admin_voting_buttons_icon_arrow,
		check: m.conversation_admin_voting_buttons_icon_check,
		minus: m.conversation_admin_voting_buttons_icon_minus,
		none: m.conversation_admin_voting_buttons_icon_none
	};
	const votingButtonIconLabel = (icon: VotingButtonIconId) => votingButtonIconLabels[icon]();

	function applySavedSettings() {
		const conversation = data.conversation;
		title = conversation.title;
		description = conversation.description ?? '';
		selectedLanguages = [conversation.defaultLanguage, ...conversation.additionalLanguages];
		selectedAccessMode = conversation.accessMode;
		authenticationRequired = conversation.authenticationRequired;
		participantStatementsEnabled = conversation.participantStatementsEnabled;
		pendingStatementsVisible = conversation.pendingStatementsVisible;
		butterflyEnabled = conversation.butterflyEnabled;
		votingContent = Object.fromEntries(
			data.languageOptions.map(({ code }) => [
				code,
				{
					headerMarkdown: conversation.votingContent[code]?.headerMarkdown ?? '',
					footerMarkdown: conversation.votingContent[code]?.footerMarkdown ?? ''
				}
			])
		);
		reportContent = Object.fromEntries(
			data.languageOptions.map(({ code }) => [
				code,
				{ headerMarkdown: conversation.reportContent[code]?.headerMarkdown ?? '' }
			])
		);
		votingButtonsEnabled = conversation.votingButtons !== null;
		votingButtonIcons = { ...(conversation.votingButtons?.icons ?? defaultVotingButtonIcons) };
		votingButtonLabels = Object.fromEntries(
			data.languageOptions.map(({ code }) => [
				code,
				{
					disagree: conversation.votingButtons?.translations[code]?.disagree ?? '',
					skip: conversation.votingButtons?.translations[code]?.skip ?? '',
					agree: conversation.votingButtons?.translations[code]?.agree ?? ''
				}
			])
		);
		if (!selectedLanguages.includes(contentEditorLanguage)) {
			contentEditorLanguage = conversation.defaultLanguage;
		}
		if (!selectedLanguages.includes(previewLanguage))
			previewLanguage = conversation.defaultLanguage;
	}

	function clearVotingButtonTranslation(language: string) {
		for (const action of votingButtonActions) votingButtonLabels[language][action] = '';
	}

	function resetVotingButtons() {
		votingButtonsEnabled = false;
		votingButtonIcons = { ...defaultVotingButtonIcons };
		for (const language of data.languageOptions) clearVotingButtonTranslation(language.code);
	}

	const accessOptions = [
		{
			value: 'public_listed',
			label: m.organization_admin_access_public_listed(),
			description: m.organization_admin_access_public_listed_description()
		},
		{
			value: 'public_unlisted',
			label: m.organization_admin_access_public_unlisted(),
			description: m.organization_admin_access_public_unlisted_description()
		},
		{
			value: 'private',
			label: m.organization_admin_access_private(),
			description: m.organization_admin_access_private_description()
		}
	] as const;
</script>

<svelte:document onfocusin={trackPendingFocus} />

<div class="mt-8">
	<header>
		<p class="text-sm font-medium text-muted-foreground">
			{m.organization_admin_settings_conversation_title()}
		</p>
		<h2 class="mt-1 text-2xl font-semibold tracking-tight">
			{m.organization_admin_configuration_title()}
		</h2>
		<p class="mt-2 text-sm text-muted-foreground">
			{m.organization_admin_settings_conversation_description()}
		</p>
	</header>

	{#if saveError}
		<p
			class="mt-6 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
			role="alert"
		>
			{saveError}
		</p>
	{:else if form?.success}
		<noscript>
			<p
				class="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-900"
				role="status"
			>
				{m.organization_admin_settings_saved()}
			</p>
		</noscript>
	{:else if form?.message}
		<p
			class="mt-6 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
			role="alert"
		>
			{form.message}
		</p>
	{/if}

	<div
		class="sr-only"
		role="region"
		aria-live="polite"
		aria-atomic="true"
		aria-label={m.organization_admin_settings_conversation_title()}
	>
		{saving ? m.conversation_admin_settings_saving() : ''}
	</div>

	<form
		method="POST"
		enctype="multipart/form-data"
		use:enhance={saveSettings}
		class="mt-6 grid max-w-3xl gap-7 rounded-xl border bg-background p-6 shadow-sm"
	>
		<fieldset class="contents" disabled={saving} inert={saving} aria-busy={saving}>
			<section class="grid gap-4">
				<div>
					<h3 class="text-sm font-semibold">{m.organization_admin_details()}</h3>
					<p class="mt-1 text-xs text-muted-foreground">
						{m.organization_admin_conversation_details_hint()}
					</p>
				</div>
				<label class="grid gap-1.5 text-sm font-medium">
					{m.organization_admin_title_label()}
					<Input name="title" bind:value={title} required />
				</label>
				{#key savedCoverVersion}
					<CoverImageUpload
						label={m.organization_admin_conversation_cover_label()}
						hint={m.organization_admin_conversation_cover_hint()}
						value={data.conversation.coverImage}
						alt={data.conversation.title}
					/>
				{/key}
				<label class="grid gap-1.5 text-sm font-medium">
					<span>{m.organization_admin_conversation_description_label()}</span>
					<span class="text-xs font-normal text-muted-foreground">
						{m.organization_admin_conversation_description_hint()}
					</span>
					<Textarea
						name="description"
						bind:value={description}
						rows={4}
						aria-label={m.organization_admin_conversation_description_aria_label()}
					/>
				</label>
			</section>

			<section class="grid gap-4 border-t pt-6">
				<div class="flex flex-wrap items-end justify-between gap-3">
					<div>
						<h3 class="text-sm font-semibold">
							{m.organization_admin_conversation_voting_content_title()}
						</h3>
						<p class="mt-1 text-xs text-muted-foreground">
							{m.organization_admin_conversation_voting_content_description()}
						</p>
					</div>
					{#if selectedLanguages.length > 1}
						<label class="grid gap-1 text-xs font-medium">
							{m.organization_admin_conversation_voting_content_language()}
							<select
								bind:value={contentEditorLanguage}
								class="border-input bg-background h-9 rounded-md border px-3 text-sm shadow-xs"
							>
								{#each selectedLanguages as language (language)}
									<option value={language}>
										{data.languageOptions.find((option) => option.code === language)?.label ??
											language}
									</option>
								{/each}
							</select>
						</label>
					{:else}
						<p class="text-xs font-medium text-muted-foreground">
							{data.languageOptions.find((option) => option.code === activeContentLanguage)
								?.label ?? activeContentLanguage}
						</p>
					{/if}
				</div>

				{#each selectedLanguages as language (language)}
					<input
						type="hidden"
						name={`votingHeader-${language}`}
						value={votingContent[language].headerMarkdown}
					/>
					<input
						type="hidden"
						name={`votingFooter-${language}`}
						value={votingContent[language].footerMarkdown}
					/>
				{/each}

				<div class="grid gap-1.5 text-sm font-medium">
					<span>{m.organization_admin_conversation_header_label()}</span>
					<p class="text-xs font-normal text-muted-foreground">
						{m.organization_admin_conversation_header_hint()}
					</p>
					<MarkdownEditor
						bind:value={votingContent[activeContentLanguage].headerMarkdown}
						minHeight="8rem"
						ariaLabel={m.organization_admin_conversation_header_aria_label()}
					/>
				</div>
				<div class="grid gap-1.5 text-sm font-medium">
					<span>{m.organization_admin_conversation_footer_label()}</span>
					<p class="text-xs font-normal text-muted-foreground">
						{m.organization_admin_conversation_footer_hint()}
					</p>
					<MarkdownEditor
						bind:value={votingContent[activeContentLanguage].footerMarkdown}
						minHeight="8rem"
						ariaLabel={m.organization_admin_conversation_footer_aria_label()}
					/>
				</div>
			</section>

			<section class="grid gap-4 border-t pt-6">
				<div class="flex flex-wrap items-end justify-between gap-3">
					<div>
						<h3 class="text-sm font-semibold">
							{m.organization_admin_conversation_report_content_title()}
						</h3>
						<p class="mt-1 text-xs text-muted-foreground">
							{m.organization_admin_conversation_report_content_description()}
						</p>
					</div>
					{#if selectedLanguages.length > 1}
						<label class="grid gap-1 text-xs font-medium">
							{m.organization_admin_conversation_voting_content_language()}
							<select
								bind:value={contentEditorLanguage}
								class="border-input bg-background h-9 rounded-md border px-3 text-sm shadow-xs"
							>
								{#each selectedLanguages as language (language)}
									<option value={language}>
										{data.languageOptions.find((option) => option.code === language)?.label ??
											language}
									</option>
								{/each}
							</select>
						</label>
					{:else}
						<p class="text-xs font-medium text-muted-foreground">
							{data.languageOptions.find((option) => option.code === activeContentLanguage)
								?.label ?? activeContentLanguage}
						</p>
					{/if}
				</div>

				{#each selectedLanguages as language (language)}
					<input
						type="hidden"
						name={`reportHeader-${language}`}
						value={reportContent[language].headerMarkdown}
					/>
				{/each}

				<div class="grid gap-1.5 text-sm font-medium">
					<span>{m.organization_admin_conversation_report_header_label()}</span>
					<p class="text-xs font-normal text-muted-foreground">
						{m.organization_admin_conversation_report_header_hint()}
					</p>
					<MarkdownEditor
						bind:value={reportContent[activeContentLanguage].headerMarkdown}
						minHeight="8rem"
						ariaLabel={m.organization_admin_conversation_report_header_aria_label()}
					/>
				</div>
			</section>

			<section class="grid gap-4 border-t pt-6">
				<div>
					<h3 class="text-sm font-semibold">{m.organization_admin_language_access()}</h3>
					<p class="mt-1 text-xs text-muted-foreground">
						{m.organization_admin_language_access_description()}
					</p>
				</div>
				<div class="grid gap-5 sm:grid-cols-2">
					<div class="grid content-start gap-1.5 text-sm font-medium">
						<span>{m.organization_admin_conversation_languages()}</span>
						<ConversationLanguageSelect
							options={data.languageOptions}
							bind:selected={selectedLanguages}
						/>
						<span class="text-xs leading-5 font-normal text-muted-foreground">
							{m.organization_admin_languages_multiple_hint()}
						</span>
					</div>
					<div class="grid content-start gap-1.5 text-sm font-medium">
						<span>{m.organization_admin_table_access()}</span>
						<FormSelect
							name="accessMode"
							label={m.organization_admin_access_select()}
							options={accessOptions}
							bind:selected={selectedAccessMode}
						/>
						<span class="text-xs leading-5 font-normal text-muted-foreground">
							{m.organization_admin_access_hint()}
						</span>
					</div>
				</div>
			</section>

			<section class="grid gap-4 border-t pt-6">
				<div class="flex items-start justify-between gap-4">
					<div>
						<h3 class="text-sm font-semibold">{m.conversation_admin_voting_buttons_title()}</h3>
						<p class="mt-1 text-xs leading-5 text-muted-foreground">
							{m.conversation_admin_voting_buttons_description()}
						</p>
					</div>
					<Switch
						id="voting-buttons-enabled"
						bind:checked={votingButtonsEnabled}
						aria-label={m.conversation_admin_voting_buttons_enable()}
					/>
				</div>

				{#if votingButtonsEnabled}
					<input type="hidden" name="votingButtonsEnabled" value="on" />
					{#if missingVotingButtonLanguages.length > 0}
						<div
							class="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
						>
							<strong>
								{missingVotingButtonLanguages.length === 1
									? m.conversation_admin_voting_buttons_missing_one()
									: m.conversation_admin_voting_buttons_missing_many({
											count: missingVotingButtonLanguages.length
										})}
							</strong>
							{m.conversation_admin_voting_buttons_missing_detail({
								languages: missingVotingButtonLanguages
									.map(
										(code) => data.languageOptions.find((language) => language.code === code)?.label
									)
									.join(', ')
							})}
						</div>
					{/if}

					<div class="grid gap-3">
						{#each selectedLanguages as language (language)}
							{@const languageOption = data.languageOptions.find(
								(option) => option.code === language
							)}
							{@const complete = configuredVotingButtonLanguages.includes(language)}
							<div
								class={`grid gap-4 rounded-xl border p-4 ${hasCustomVotingButtonLabels && !complete ? 'border-amber-300 bg-amber-50/40' : 'bg-muted/20'}`}
							>
								<div class="flex items-center justify-between gap-3">
									<div>
										<p class="text-sm font-semibold">{languageOption?.label ?? language}</p>
										<p class="mt-0.5 text-xs text-muted-foreground">
											{complete
												? m.conversation_admin_voting_buttons_configured()
												: m.conversation_admin_voting_buttons_defaults()}
										</p>
									</div>
									{#if votingButtonActions.some((action) => votingButtonLabels[language][action])}
										<Button
											type="button"
											variant="ghost"
											onclick={() => clearVotingButtonTranslation(language)}
										>
											{m.conversation_admin_voting_buttons_delete_translation()}
										</Button>
									{/if}
								</div>
								<div class="grid gap-3 sm:grid-cols-3">
									{#each votingButtonActions as action (action)}
										<label class="grid gap-1.5 text-sm font-medium">
											{actionLabels[action]}
											<Input
												name={`votingButtonLabel-${language}-${action}`}
												bind:value={votingButtonLabels[language][action]}
												placeholder={defaultPreviewLabels[action]}
												maxlength={80}
											/>
										</label>
									{/each}
								</div>
							</div>
						{/each}
					</div>

					<div class="grid gap-3 rounded-xl border bg-muted/20 p-4">
						<div>
							<h4 class="text-sm font-semibold">
								{m.conversation_admin_voting_buttons_icons_title()}
							</h4>
							<p class="mt-0.5 text-xs text-muted-foreground">
								{m.conversation_admin_voting_buttons_icons_description()}
							</p>
						</div>
						<div class="grid gap-3 sm:grid-cols-3">
							{#each votingButtonActions as action (action)}
								<label class="grid gap-1.5 text-sm font-medium">
									{actionLabels[action]}
									<select
										name={`votingButtonIcon-${action}`}
										bind:value={votingButtonIcons[action]}
										class="border-input bg-background h-9 rounded-md border px-3 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
									>
										{#each votingButtonIconOptions as icon (icon)}
											<option value={icon}>{votingButtonIconLabel(icon)}</option>
										{/each}
									</select>
								</label>
							{/each}
						</div>
					</div>

					<div class="grid gap-4 rounded-xl border p-4">
						<div class="flex flex-wrap items-end justify-between gap-3">
							<div>
								<h4 class="text-sm font-semibold">
									{m.conversation_admin_voting_buttons_preview_title()}
								</h4>
								<p class="mt-0.5 text-xs text-muted-foreground">
									{m.conversation_admin_voting_buttons_preview_description()}
								</p>
							</div>
							<label class="grid gap-1 text-xs font-medium">
								{m.conversation_admin_voting_buttons_preview_language()}
								<select
									bind:value={previewLanguage}
									class="border-input bg-background h-9 rounded-md border px-3 text-sm shadow-xs"
								>
									{#each selectedLanguages as language (language)}
										<option value={language}>
											{data.languageOptions.find((option) => option.code === language)?.label ??
												language}
										</option>
									{/each}
								</select>
							</label>
						</div>
						<div class="flex flex-wrap items-center justify-center gap-3 sm:gap-6">
							{#each votingButtonActions as action (action)}
								<VotingActionButton
									{action}
									color={action === 'agree' ? 'teal' : action === 'disagree' ? 'red' : 'neutral'}
									variant={action === 'skip' ? 'ghost' : 'outline'}
									icon={votingButtonIcons[action]}
									label={previewLabels?.[action]?.trim() || defaultPreviewLabels[action]}
								/>
							{/each}
						</div>
					</div>

					<div>
						<Button type="button" variant="outline" onclick={resetVotingButtons}>
							{m.conversation_admin_voting_buttons_delete_configuration()}
						</Button>
					</div>
				{/if}
			</section>

			<section class="grid gap-4 border-t pt-6">
				<div>
					<h3 class="text-sm font-semibold">{m.organization_admin_participation()}</h3>
					<p class="mt-1 text-xs text-muted-foreground">
						{m.organization_admin_participation_description()}
					</p>
				</div>
				<div class="grid gap-3">
					<div class="flex items-center justify-between gap-4 rounded-xl border bg-muted/20 p-4">
						<div>
							<label for="authentication-required" class="text-sm font-medium">
								{m.organization_admin_authentication_require()}
							</label>
							<p class="mt-1 text-xs leading-5 text-muted-foreground">
								{m.organization_admin_authentication_require_description()}
							</p>
						</div>
						<Switch
							id="authentication-required"
							name="authenticationRequired"
							value="on"
							bind:checked={authenticationRequired}
						/>
					</div>

					<div class="flex items-center justify-between gap-4 rounded-xl border bg-muted/20 p-4">
						<div>
							<label for="participant-statements-enabled" class="text-sm font-medium">
								{m.organization_admin_participant_statements_allow()}
							</label>
							<p class="mt-1 text-xs leading-5 text-muted-foreground">
								{m.organization_admin_participant_statements_allow_description()}
							</p>
						</div>
						<Switch
							id="participant-statements-enabled"
							name="participantStatementsEnabled"
							value="on"
							bind:checked={participantStatementsEnabled}
						/>
					</div>

					<div class="flex items-center justify-between gap-4 rounded-xl border bg-muted/20 p-4">
						<div>
							<label for="pending-statements-visible" class="text-sm font-medium">
								{m.organization_admin_pending_statements_visible()}
							</label>
							<p class="mt-1 text-xs leading-5 text-muted-foreground">
								{m.organization_admin_pending_statements_visible_description()}
							</p>
						</div>
						<Switch
							id="pending-statements-visible"
							name="pendingStatementsVisible"
							value="on"
							bind:checked={pendingStatementsVisible}
						/>
					</div>

					<div class="flex items-center justify-between gap-4 rounded-xl border bg-muted/20 p-4">
						<div>
							<label for="butterfly-enabled" class="text-sm font-medium">
								{m.organization_admin_butterfly_enabled()}
							</label>
							<p class="mt-1 text-xs leading-5 text-muted-foreground">
								{m.organization_admin_butterfly_enabled_description()}
							</p>
						</div>
						<Switch
							id="butterfly-enabled"
							name="butterflyEnabled"
							value="on"
							bind:checked={butterflyEnabled}
						/>
					</div>
				</div>
			</section>

			<div class="border-t pt-6">
				<Button type="submit" disabled={saving} aria-busy={saving}>
					{saving ? m.conversation_admin_settings_saving() : m.organization_admin_save_changes()}
				</Button>
			</div>
		</fieldset>
	</form>
</div>
