<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import { Badge, type BadgeVariant } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Textarea } from '$lib/components/ui/textarea';
	import { resolveAvatarSeed } from '$lib/avatar/seed';
	import UserAvatar from '$lib/components/user-avatar.svelte';
	import StatementModerationBadge from '$lib/components/statement-moderation-badge.svelte';
	import {
		moderationVerdictLabel,
		statementRejectionLabel,
		statementModerationReasonLabel
	} from '$lib/statement-moderation';
	import { getLanguageDisplayName } from '$lib/language-preference';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
	import MessageSquareQuoteIcon from '@lucide/svelte/icons/message-square-quote';
	import StatementModerationControls from '../statement-moderation-controls.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const editableLanguages = $derived(
		[
			data.conversation.defaultLanguage,
			...data.conversation.additionalLanguages,
			...data.statement.translations.map((translation) => translation.language)
		].filter(
			(language, index, languages) =>
				language.toLowerCase() !== data.statement.originalLanguage.toLowerCase() &&
				languages.findIndex((candidate) => candidate.toLowerCase() === language.toLowerCase()) ===
					index
		)
	);
	const translationFor = (language: string) =>
		data.statement.translations.find(
			(translation) => translation.language.toLowerCase() === language.toLowerCase()
		);

	const statementsHref = $derived(
		resolve(`/o/${data.organization.slug}/admin/conversations/${data.conversation.slug}/statements`)
	);
	const overviewHref = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}`
	);
	const statusLabel = (status: string) =>
		status === 'draft'
			? m.organization_admin_pending_review()
			: status === 'rejected'
				? m.organization_statement_status_denied()
				: status === 'published'
					? m.organization_statement_status_published()
					: m.organization_statement_status_archived();
	const statusVariant = (status: string): BadgeVariant =>
		status === 'published' ? 'default' : status === 'draft' ? 'secondary' : 'outline';
	const formatDateTime = (value: string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
			new Date(value)
		);
</script>

<svelte:head>
	<title
		>{m.organization_admin_meta_title({
			section: m.organization_admin_table_statement(),
			organization: data.conversation.title
		})}</title
	>
</svelte:head>

<div class="mt-8 min-w-0 [overflow-wrap:anywhere]">
	<a
		href={statementsHref}
		class="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
	>
		<ArrowLeftIcon class="size-4" />
		{m.organization_admin_statements_title()}
	</a>

	<div class="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
		<div>
			<p class="text-sm font-medium text-muted-foreground">
				{m.organization_admin_statement_detail()}
			</p>
			<h2 class="mt-1 text-2xl font-semibold tracking-tight">
				{m.organization_admin_table_statement()}
				<span class="text-muted-foreground tabular-nums">#{data.statement.number}</span>
			</h2>
		</div>
		<div class="flex flex-wrap items-center gap-2">
			<Badge variant={statusVariant(data.statement.status)} class="capitalize">
				{statusLabel(data.statement.status)}
			</Badge>
			{#if data.statement.status === 'draft'}
				<Button href={overviewHref} size="sm">{m.organization_admin_statement_open_queue()}</Button>
			{/if}
		</div>
	</div>

	<div class="mt-6 grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)]">
		<div class="grid content-start gap-6">
			<Card.Root class="gap-0 overflow-hidden py-0">
				<Card.Content class="p-6 sm:p-8">
					<div
						class="flex size-10 items-center justify-center rounded-full bg-[#f2cb05] text-black"
					>
						<MessageSquareQuoteIcon class="size-5" />
					</div>
					<p class="mt-6 text-2xl leading-9 font-semibold tracking-tight sm:text-3xl sm:leading-11">
						{data.statement.body}
					</p>
				</Card.Content>
				<div class="border-t bg-muted/20 px-6 py-4 text-xs text-muted-foreground sm:px-8">
					{m.organization_admin_statement_submitted({
						date: formatDateTime(data.statement.createdAt)
					})}
				</div>
			</Card.Root>

			{#if editableLanguages.length > 0}
				<Card.Root>
					<Card.Header>
						<Card.Title>{m.organization_admin_statement_translations()}</Card.Title>
						<Card.Description>
							{m.organization_admin_statement_translation_description({
								language: getLanguageDisplayName(data.statement.originalLanguage),
								code: data.statement.originalLanguage
							})}
						</Card.Description>
					</Card.Header>
					<Card.Content class="grid gap-5">
						{#if form?.message}
							<p
								class={`rounded-lg border px-3 py-2 text-sm ${form.success ? 'border-green-200 bg-green-50 text-green-900' : 'border-destructive/30 bg-destructive/5 text-destructive'}`}
								role={form.success ? 'status' : 'alert'}
							>
								{form.message}
							</p>
						{/if}
						{#each editableLanguages as language (language)}
							{@const translation = translationFor(language)}
							<div class="grid gap-3 rounded-xl border p-4">
								<div class="flex items-center justify-between gap-3">
									<div>
										<p class="text-sm font-semibold">{getLanguageDisplayName(language)}</p>
										<p class="text-xs text-muted-foreground">{language}</p>
									</div>
									{#if translation}
										<Badge variant="secondary"
											>{m.organization_admin_statement_translation_saved()}</Badge
										>
									{:else}
										<Badge variant="outline"
											>{m.organization_admin_statement_translation_missing()}</Badge
										>
									{/if}
								</div>
								{#if data.conversationPermissions.canModerate}
									<form method="POST" action="?/saveTranslation" use:enhance class="grid gap-3">
										<input type="hidden" name="language" value={language} />
										<Textarea
											name="body"
											rows={4}
											value={translation?.body ?? ''}
											required
											maxlength={20000}
										/>
										<div>
											<Button type="submit" size="sm"
												>{m.organization_admin_statement_translation_save()}</Button
											>
										</div>
									</form>
									{#if translation}
										<form method="POST" action="?/deleteTranslation" use:enhance>
											<input type="hidden" name="language" value={language} />
											<Button type="submit" size="sm" variant="outline"
												>{m.organization_admin_statement_translation_delete()}</Button
											>
										</form>
									{/if}
								{:else}
									<p class="whitespace-pre-wrap text-sm leading-6">
										{translation?.body ?? m.organization_admin_statement_translation_none()}
									</p>
								{/if}
							</div>
						{/each}
					</Card.Content>
				</Card.Root>
			{/if}

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.organization_admin_statement_voting()}</Card.Title>
					<Card.Description>{m.organization_admin_statement_voting_description()}</Card.Description>
				</Card.Header>
				<Card.Content>
					<div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
						<div class="rounded-xl border p-4">
							<p class="text-xs text-muted-foreground">{m.organization_admin_statement_total()}</p>
							<p class="mt-2 text-2xl font-semibold tabular-nums">{data.statement.votes.total}</p>
						</div>
						<div class="rounded-xl border border-[#0c9c9c]/25 bg-[#0c9c9c]/5 p-4">
							<p class="text-xs text-[#087878]">{m.organization_admin_statement_agree()}</p>
							<p class="mt-2 text-2xl font-semibold tabular-nums">{data.statement.votes.agree}</p>
						</div>
						<div class="rounded-xl border border-[#bb3636]/25 bg-[#bb3636]/5 p-4">
							<p class="text-xs text-[#9b2e2e]">{m.organization_admin_statement_disagree()}</p>
							<p class="mt-2 text-2xl font-semibold tabular-nums">
								{data.statement.votes.disagree}
							</p>
						</div>
						<div class="rounded-xl border p-4">
							<p class="text-xs text-muted-foreground">{m.organization_admin_statement_passed()}</p>
							<p class="mt-2 text-2xl font-semibold tabular-nums">{data.statement.votes.skip}</p>
						</div>
					</div>
				</Card.Content>
			</Card.Root>
		</div>

		<aside class="grid min-w-0 content-start gap-6">
			{#if data.conversationPermissions.canModerate && (data.statement.status === 'draft' || data.statement.status === 'published')}
				<Card.Root>
					<Card.Header
						><Card.Title>{m.conversation_admin_moderation_title()}</Card.Title></Card.Header
					>
					<Card.Content>
						{#key data.statement.id}
							<StatementModerationControls
								organizationSlug={data.organization.slug}
								conversationSlug={data.conversation.slug}
								statementId={data.statement.id}
								number={data.statement.number}
								status={data.statement.status}
								canModerate={data.conversationPermissions.canModerate}
							/>
						{/key}
					</Card.Content>
				</Card.Root>
			{/if}
			<Card.Root>
				<Card.Header>
					<Card.Title>{m.organization_admin_statement_submitted_by()}</Card.Title>
				</Card.Header>
				<Card.Content>
					<div class="flex items-center gap-3">
						{#if data.statement.author?.kind === 'member'}
							<UserAvatar
								seed={resolveAvatarSeed({
									id: data.statement.author.userId,
									avatarSeed: data.statement.author.avatarSeed
								})}
								image={data.statement.author.image}
								class="size-11"
							/>
						{:else}
							<span
								class="flex size-11 items-center justify-center rounded-full bg-muted text-sm font-semibold"
							>
								P
							</span>
						{/if}
						<div class="min-w-0">
							<p class="truncate text-sm font-semibold">
								{data.statement.author?.name ?? m.organization_admin_anonymous_participant()}
							</p>
							{#if data.statement.author?.email}
								<p class="truncate text-xs text-muted-foreground">{data.statement.author.email}</p>
							{:else}
								<p class="text-xs text-muted-foreground">
									{data.statement.author?.kind === 'provided'
										? m.organization_admin_statement_attribution_provided()
										: m.organization_admin_participant()}
								</p>
							{/if}
						</div>
					</div>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>{m.organization_admin_statement_moderation()}</Card.Title>
				</Card.Header>
				<Card.Content>
					<dl class="grid gap-4 text-sm">
						<div>
							<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
								{m.organization_admin_table_status()}
							</dt>
							<dd class="mt-1 font-medium">{statusLabel(data.statement.status)}</dd>
						</div>
						{#if data.statement.moderatedAt}
							<div>
								<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
									{m.organization_admin_statement_reviewed()}
								</dt>
								<dd class="mt-1">{formatDateTime(data.statement.moderatedAt)}</dd>
							</div>
						{/if}
						{#if data.statement.moderator}
							<div>
								<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
									{m.organization_admin_statement_reviewed_by()}
								</dt>
								<dd class="mt-1 font-medium">{data.statement.moderator.name}</dd>
								<dd class="text-xs text-muted-foreground">{data.statement.moderator.email}</dd>
							</div>
						{/if}
						{#if data.statement.rejectionComment}
							<div class="rounded-lg border border-destructive/20 bg-destructive/5 p-3">
								<dt class="text-xs font-medium text-destructive">
									{m.organization_admin_statement_rejection_comment()}
								</dt>
								{#if data.statement.rejectionType}
									<dd class="mt-1 text-xs font-medium">
										{statementRejectionLabel(data.statement.rejectionType)}
									</dd>
								{/if}
								<dd class="mt-1 leading-5">{data.statement.rejectionComment}</dd>
							</div>
						{/if}
					</dl>
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header>
					<Card.Title>
						{data.statement.status === 'draft'
							? m.organization_admin_moderation_ai_card_title()
							: m.organization_admin_moderation_ai_history_card_title()}
					</Card.Title>
					<Card.Description>
						{data.statement.status === 'draft'
							? m.organization_admin_moderation_ai_card_description()
							: m.organization_admin_moderation_ai_history_card_description()}
					</Card.Description>
				</Card.Header>
				<Card.Content>
					<StatementModerationBadge
						moderation={data.statement.moderation}
						reviewed={data.statement.status !== 'draft'}
					/>
					{#if data.statement.moderation?.status === 'failed'}
						<p class="mt-4 text-sm leading-6 text-muted-foreground">
							{#if data.statement.moderation.error}
								{m.organization_admin_moderation_ai_failed_detail_error({
									error: data.statement.moderation.error
								})}
							{:else}
								{m.organization_admin_moderation_ai_failed_detail()}
							{/if}
						</p>
					{/if}
					{#if data.statement.moderation?.status === 'complete' && data.statement.moderation.verdict && data.statement.moderation.verdict !== 'ok'}
						<dl class="mt-4 grid gap-3 text-sm">
							<div>
								<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
									{m.organization_admin_moderation_ai_verdict_heading()}
								</dt>
								<dd class="mt-1 font-medium">
									{moderationVerdictLabel(data.statement.moderation.verdict)}
								</dd>
							</div>
							{#if data.statement.moderation.reasons.length > 0}
								<div>
									<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
										{m.organization_admin_moderation_ai_categories_heading()}
									</dt>
									<dd class="mt-1">
										{data.statement.moderation.reasons
											.map(statementModerationReasonLabel)
											.join(', ')}
									</dd>
								</div>
							{/if}
							<div>
								<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
									{m.organization_admin_moderation_ai_model_heading()}
								</dt>
								<dd class="mt-1 text-xs text-muted-foreground">
									{#if data.statement.moderation.confidence !== null}
										{m.organization_admin_moderation_ai_provenance_confidence({
											model: data.statement.moderation.model,
											date: formatDateTime(data.statement.moderation.assessedAt),
											confidence: Math.round(data.statement.moderation.confidence * 100)
										})}
									{:else}
										{m.organization_admin_moderation_ai_provenance({
											model: data.statement.moderation.model,
											date: formatDateTime(data.statement.moderation.assessedAt)
										})}
									{/if}
								</dd>
							</div>
						</dl>
					{/if}
				</Card.Content>
			</Card.Root>

			<Card.Root>
				<Card.Header
					><Card.Title>{m.organization_admin_statement_placement()}</Card.Title></Card.Header
				>
				<Card.Content>
					<p class="text-sm font-medium">
						{data.statement.position === null
							? m.organization_admin_statement_adaptive_pool()
							: m.organization_admin_statement_fixed_step({ step: data.statement.position + 1 })}
					</p>
					<p class="mt-1 text-xs leading-5 text-muted-foreground">
						{data.statement.position === null
							? m.organization_admin_statement_adaptive_description()
							: m.organization_admin_statement_fixed_description()}
					</p>
				</Card.Content>
			</Card.Root>
		</aside>
	</div>
</div>
