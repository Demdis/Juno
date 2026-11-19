<script lang="ts">
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import {
		AMBASSADOR_SCOREBOARD_MAX_HIGHLIGHTED,
		AMBASSADOR_SCOREBOARD_TITLE_MAX_LENGTH,
		ambassadorScoreboardPath,
		type LocalizedAmbassadorScoreboardText
	} from '$lib/ambassador-scoreboard';
	import { conversationLanguageOptions } from '$lib/conversation-languages';
	import { MarkdownEditor } from '$lib/components/markdown';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import * as m from '$lib/paraglide/messages';
	import { untrack } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { saveAmbassadorScoreboard } from './ambassadors.remote';

	type Scoreboard = {
		created: boolean;
		highlightedCount: number;
		content: LocalizedAmbassadorScoreboardText;
		languages: string[];
		ranking: { name: string; votes: number }[];
	};

	let {
		organizationSlug,
		conversationSlug,
		initial
	}: { organizationSlug: string; conversationSlug: string; initial: Scoreboard } = $props();

	const toDraft = (scoreboard: Scoreboard) =>
		Object.fromEntries(
			scoreboard.languages.map((language) => [
				language,
				{
					title: scoreboard.content[language]?.title ?? '',
					descriptionMarkdown: scoreboard.content[language]?.descriptionMarkdown ?? ''
				}
			])
		);

	let saved = $state(untrack(() => initial));
	let draft = $state(untrack(() => toDraft(initial)));
	let highlightedCount = $state(untrack(() => initial.highlightedCount));
	let editorLanguage = $state(untrack(() => initial.languages[0]));
	let pending = $state(false);

	const pagePath = $derived(ambassadorScoreboardPath(organizationSlug, conversationSlug));
	const languageLabel = (code: string) =>
		conversationLanguageOptions.find((option) => option.code === code)?.label ?? code;
	const highlightedValid = $derived(
		Number.isInteger(highlightedCount) &&
			highlightedCount >= 0 &&
			highlightedCount <= AMBASSADOR_SCOREBOARD_MAX_HIGHLIGHTED
	);

	async function save(event: SubmitEvent) {
		event.preventDefault();
		if (!highlightedValid) return;
		pending = true;
		try {
			const result = await saveAmbassadorScoreboard({
				organizationSlug,
				conversationSlug,
				highlightedCount,
				content: draft
			});
			toast.success(
				saved.created
					? m.conversation_ambassador_scoreboard_saved_success()
					: m.conversation_ambassador_scoreboard_created_success()
			);
			saved = result;
			draft = toDraft(result);
			highlightedCount = result.highlightedCount;
		} catch {
			toast.error(m.conversation_ambassador_scoreboard_save_error());
		} finally {
			pending = false;
		}
	}
</script>

<form class="grid gap-6" onsubmit={save}>
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div>
			<div class="flex items-center gap-2">
				<h3 class="text-lg font-semibold">
					{m.conversation_ambassador_scoreboard_settings_title()}
				</h3>
				{#if saved.created}
					<Badge>{m.conversation_ambassador_scoreboard_status_created()}</Badge>
				{:else}
					<Badge variant="outline">{m.conversation_ambassador_scoreboard_status_missing()}</Badge>
				{/if}
			</div>
			<p class="mt-1 max-w-2xl text-sm text-muted-foreground">
				{m.conversation_ambassador_scoreboard_settings_description()}
			</p>
		</div>
		{#if saved.created}
			<Button href={pagePath} target="_blank" rel="noopener" variant="outline" size="sm">
				{m.conversation_ambassador_scoreboard_open_page()}
				<ExternalLinkIcon class="size-4" />
			</Button>
		{/if}
	</div>

	<div class="grid gap-4">
		<div class="flex flex-wrap items-end justify-between gap-3">
			<p class="text-sm font-medium">{m.conversation_ambassador_scoreboard_page_text()}</p>
			{#if saved.languages.length > 1}
				<label class="grid gap-1 text-xs font-medium">
					{m.conversation_ambassador_scoreboard_language()}
					<select
						bind:value={editorLanguage}
						class="border-input bg-background h-9 rounded-md border px-3 text-sm shadow-xs"
					>
						{#each saved.languages as language (language)}
							<option value={language}>{languageLabel(language)}</option>
						{/each}
					</select>
				</label>
			{:else}
				<p class="text-xs font-medium text-muted-foreground">{languageLabel(editorLanguage)}</p>
			{/if}
		</div>

		{#key editorLanguage}
			<label class="grid gap-1.5 text-sm font-medium">
				{m.conversation_ambassador_scoreboard_title_label()}
				<Input
					bind:value={draft[editorLanguage].title}
					maxlength={AMBASSADOR_SCOREBOARD_TITLE_MAX_LENGTH}
					placeholder={m.conversation_ambassador_scoreboard_title_placeholder()}
				/>
			</label>
			<div class="grid gap-1.5 text-sm font-medium">
				<span>{m.conversation_ambassador_scoreboard_description_label()}</span>
				<p class="text-xs font-normal text-muted-foreground">
					{m.conversation_ambassador_scoreboard_description_hint()}
				</p>
				<MarkdownEditor
					bind:value={draft[editorLanguage].descriptionMarkdown}
					minHeight="8rem"
					ariaLabel={m.conversation_ambassador_scoreboard_description_aria_label()}
				/>
			</div>
		{/key}
	</div>

	<label class="grid max-w-xs gap-1.5 text-sm font-medium">
		{m.conversation_ambassador_scoreboard_highlighted_label()}
		<Input
			type="number"
			min={0}
			max={AMBASSADOR_SCOREBOARD_MAX_HIGHLIGHTED}
			step={1}
			bind:value={highlightedCount}
			aria-invalid={!highlightedValid || undefined}
			class="w-28"
		/>
		<span class="text-xs font-normal text-muted-foreground">
			{m.conversation_ambassador_scoreboard_highlighted_hint()}
		</span>
	</label>

	<div class="flex flex-wrap items-center gap-3 border-t pt-5">
		<Button type="submit" disabled={pending || !highlightedValid}>
			{saved.created
				? m.conversation_ambassador_scoreboard_save()
				: m.conversation_ambassador_scoreboard_create()}
		</Button>
		<p class="text-sm text-muted-foreground">
			{m.conversation_ambassador_scoreboard_ambassador_count({ count: saved.ranking.length })}
		</p>
	</div>
</form>
