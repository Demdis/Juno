<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import type { SubmitFunction } from '@sveltejs/kit';
	import { Button } from '$lib/components/ui/button';
	import * as Dialog from '$lib/components/ui/dialog';
	import ConversationActivityChart, {
		activityMetricHasBreakdown,
		activityMetricLabel,
		activityMetrics,
		activitySeries,
		activitySeriesLabel,
		activitySeriesStyles,
		activityValue,
		type ActivityMetric,
		type ActivitySeries
	} from '$lib/components/conversation-activity-chart.svelte';
	import ConversationLinkBuilder from '$lib/components/conversation-link-builder.svelte';
	import * as Card from '$lib/components/ui/card';
	import * as Table from '$lib/components/ui/table';
	import * as ToggleGroup from '$lib/components/ui/toggle-group';
	import { Badge } from '$lib/components/ui/badge';
	import { Textarea } from '$lib/components/ui/textarea';
	import { Input } from '$lib/components/ui/input';
	import {
		predefinedStatementRejections,
		type StatementRejectionType
	} from '$lib/statement-rejection';
	import StatementModerationBadge from '$lib/components/statement-moderation-badge.svelte';
	import { suggestedRejectionTypeForReasons } from '$lib/statement-moderation';
	import { resolveAvatarSeed } from '$lib/avatar/seed';
	import UserAvatar from '$lib/components/user-avatar.svelte';
	import CheckIcon from '@lucide/svelte/icons/check';
	import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
	import MessageSquareQuoteIcon from '@lucide/svelte/icons/message-square-quote';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import XIcon from '@lucide/svelte/icons/x';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import { LayerCake, Svg } from 'layercake';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let queueIndex = $state(0);
	let rejecting = $state(false);
	let rejectionType = $state<StatementRejectionType>('question');
	let activityMetric = $state<ActivityMetric>('votes');
	let visibleActivitySeries = $state<ActivitySeries[]>([...activitySeries]);
	const toggleActivitySeries = (series: ActivitySeries) => {
		if (visibleActivitySeries.includes(series)) {
			if (visibleActivitySeries.length === 1) return;
			visibleActivitySeries = visibleActivitySeries.filter((value) => value !== series);
			return;
		}
		visibleActivitySeries = activitySeries.filter(
			(value) => value === series || visibleActivitySeries.includes(value)
		);
	};
	const activityTimeline = $derived(data.activityTimeline);
	const conversationParticipantPath = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/c/${encodeURIComponent(data.conversation.slug)}`
	);
	const latestActivity = $derived(activityTimeline.at(-1));
	const activityBreakdownAvailable = $derived(
		data.clusteringPublished && activityMetricHasBreakdown(activityMetric)
	);
	const chartSeries = $derived<ActivitySeries[]>(
		activityBreakdownAvailable ? visibleActivitySeries : ['all']
	);
	const activityTimeDomain = $derived.by(() => {
		const start = activityTimeline[0]?.at ?? 0;
		return [start, Math.max(start + 1, activityTimeline.at(-1)?.at ?? start)];
	});
	const pendingStatements = $derived(data.pendingStatements);
	const inventoryPath = $derived(
		`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/statements` as `/o/${string}/admin/conversations/${string}/statements`
	);
	const publicReportAvailable = $derived(
		data.conversation.accessMode !== 'private' &&
			(data.conversation.status === 'open' || data.conversation.status === 'closed')
	);
	let votingCopyState = $state<'idle' | 'copied' | 'failed'>('idle');
	let votingLinkOrigin = $state('');
	const canonicalVotingUrl = $derived(
		votingLinkOrigin
			? new URL(conversationParticipantPath, votingLinkOrigin).href
			: conversationParticipantPath
	);
	async function copyVotingLink() {
		votingLinkOrigin = window.location.origin;
		try {
			await navigator.clipboard.writeText(canonicalVotingUrl);
			votingCopyState = 'copied';
		} catch {
			votingCopyState = 'failed';
		}
	}
	const currentStatement = $derived(
		pendingStatements.length > 0
			? pendingStatements[queueIndex % pendingStatements.length]
			: undefined
	);
	const suggestedRejectionType = $derived(
		currentStatement?.moderation
			? currentStatement.moderation.status === 'complete'
				? (suggestedRejectionTypeForReasons(currentStatement.moderation.reasons) ?? 'question')
				: 'question'
			: 'question'
	);
	function openReject() {
		rejectionType = suggestedRejectionType;
		rejecting = true;
	}

	const rejectionLabels = {
		hate_speech: m.conversation_admin_moderation_reason_hate_speech,
		vulgar: m.conversation_admin_moderation_reason_vulgar,
		oppressive_ideology: m.conversation_admin_moderation_reason_oppressive_ideology,
		dignity_attack: m.conversation_admin_moderation_reason_dignity_attack,
		question: m.conversation_admin_moderation_reason_question,
		duplicate: m.conversation_admin_moderation_reason_duplicate,
		not_yes_no: m.conversation_admin_moderation_reason_not_yes_no,
		off_topic: m.conversation_admin_moderation_reason_off_topic,
		not_original: m.conversation_admin_moderation_reason_not_original,
		unclear: m.conversation_admin_moderation_reason_unclear
	};

	const handleModeration: SubmitFunction = () => {
		return async ({ result, update }) => {
			await update();
			if (result.type === 'success') {
				queueIndex = 0;
				rejecting = false;
				rejectionType = 'question';
			}
		};
	};

	function skipStatement() {
		if (pendingStatements.length < 2) return;
		queueIndex = (queueIndex + 1) % pendingStatements.length;
		rejecting = false;
		rejectionType = 'question';
	}

	const accessLabel = (accessMode: string) =>
		accessMode === 'public_listed'
			? m.organization_admin_access_public_listed()
			: accessMode === 'public_unlisted'
				? m.organization_admin_access_public_unlisted()
				: m.organization_admin_access_private();
	const languageName = (language: string) => {
		try {
			return new Intl.DisplayNames([getLocale()], { type: 'language' }).of(language) ?? language;
		} catch {
			return language.toUpperCase();
		}
	};
	const configuredConversationLanguages = $derived([
		data.conversation.defaultLanguage,
		...data.conversation.additionalLanguages
	]);
	const customVotingButtonLanguageCount = $derived(
		data.conversation.votingButtons
			? configuredConversationLanguages.filter(
					(language) => data.conversation.votingButtons?.translations[language]
				).length
			: 0
	);
	const missingVotingButtonLanguageCount = $derived(
		customVotingButtonLanguageCount > 0
			? configuredConversationLanguages.length - customVotingButtonLanguageCount
			: 0
	);
	const votingButtonConfigurationLabel = $derived(
		data.conversation.votingButtons
			? customVotingButtonLanguageCount > 0
				? m.conversation_admin_overview_voting_custom_wording({
						configured: customVotingButtonLanguageCount,
						total: configuredConversationLanguages.length
					})
				: m.conversation_admin_overview_voting_custom_icons()
			: m.conversation_admin_overview_voting_defaults()
	);
	const formatNumber = (value: number) => new Intl.NumberFormat(getLocale()).format(value);
	const formatDate = (value: string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(new Date(value));

	type LifecycleAction = 'open' | 'close' | 'draft';
	let confirmingLifecycle = $state<LifecycleAction | null>(null);
	const lifecycleConfirmation = $derived.by(() => {
		if (confirmingLifecycle === 'close') {
			return {
				title: m.conversation_admin_overview_close_title(),
				description: m.conversation_admin_overview_close_description(),
				confirmLabel: m.conversation_admin_lifecycle_close_action()
			};
		}
		if (confirmingLifecycle === 'draft') {
			return {
				title: m.conversation_admin_overview_draft_title(),
				description: m.conversation_admin_overview_draft_description(),
				confirmLabel: m.conversation_admin_lifecycle_draft_action()
			};
		}
		if (confirmingLifecycle === 'open' && data.conversation.status === 'closed') {
			return {
				title: m.conversation_admin_overview_reopen_title(),
				description: m.conversation_admin_overview_reopen_description(),
				confirmLabel: m.conversation_admin_lifecycle_reopen_action()
			};
		}
		if (confirmingLifecycle === 'open') {
			return {
				title: m.conversation_admin_overview_open_title(),
				description: m.conversation_admin_overview_open_description(),
				confirmLabel: m.conversation_admin_lifecycle_open_action()
			};
		}
		return null;
	});
	const handleLifecycle: SubmitFunction = () => {
		return async ({ update }) => {
			await update();
			confirmingLifecycle = null;
		};
	};
</script>

{#snippet lifecycleVersion()}
	<input type="hidden" name="expectedStatus" value={data.conversation.status} />
	<input type="hidden" name="expectedUpdatedAt" value={data.conversation.updatedAt} />
{/snippet}

<section class="mt-6" aria-label={m.conversation_admin_overview_destinations()}>
	<div class="flex flex-wrap items-center gap-3">
		<div class="flex flex-wrap items-center gap-2">
			<Button href={conversationParticipantPath}>
				{m.conversation_admin_overview_open_voting()}
				<ExternalLinkIcon data-icon="inline-end" />
			</Button>
			<Button
				type="button"
				variant="outline"
				onclick={copyVotingLink}
				aria-label={m.conversation_admin_overview_copy_voting()}
			>
				<CopyIcon data-icon="inline-start" />
				{votingCopyState === 'copied'
					? m.conversation_admin_link_copied_action()
					: m.conversation_admin_link_copy_action()}
			</Button>
		</div>
		{#if publicReportAvailable}
			<Button href={`${conversationParticipantPath}/report`}>
				{m.conversation_report_view_public()}
				<ExternalLinkIcon data-icon="inline-end" />
			</Button>
		{:else}
			<Button disabled>{m.conversation_report_view_public()}</Button>
		{/if}
	</div>
	<p
		class="mt-2 text-sm text-muted-foreground"
		role="status"
		class:text-destructive={votingCopyState === 'failed'}
	>
		{votingCopyState === 'copied'
			? m.conversation_admin_link_copied_feedback()
			: votingCopyState === 'failed'
				? m.conversation_admin_overview_copy_failed()
				: ''}
	</p>
	{#if votingCopyState === 'failed'}
		<div class="mt-2 max-w-xl space-y-2">
			<label for="canonical-voting-url" class="text-sm font-medium"
				>{m.conversation_admin_overview_voting_url()}</label
			>
			<Input
				id="canonical-voting-url"
				value={canonicalVotingUrl}
				readonly
				onfocus={(event) => event.currentTarget.select()}
			/>
		</div>
	{/if}
	{#if !publicReportAvailable}
		<p class="text-xs text-muted-foreground">
			{m.conversation_admin_overview_report_availability()}
		</p>
	{/if}
	{#if data.permissions.canReadSources}
		<Dialog.Root>
			<Dialog.Trigger
				class="mt-3 inline-flex min-h-9 items-center rounded-md border px-3 text-sm font-medium hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
			>
				{m.conversation_admin_link_title()}
			</Dialog.Trigger>
			<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-xl">
				<Dialog.Header>
					<Dialog.Title>{m.conversation_admin_link_title()}</Dialog.Title>
					<Dialog.Description>{m.conversation_admin_link_description()}</Dialog.Description>
				</Dialog.Header>
				<ConversationLinkBuilder
					basePath={conversationParticipantPath}
					mode={{ kind: 'select', sources: data.activeSources }}
				/>
			</Dialog.Content>
		</Dialog.Root>
	{/if}
	{#if data.conversationPermissions.canReadStatements}
		<a
			href={resolve(inventoryPath)}
			class="mt-3 ml-3 inline-flex rounded-sm text-sm font-medium underline underline-offset-4 focus-visible:ring-2 focus-visible:ring-ring"
			>{m.conversation_admin_overview_all_opinions()}</a
		>
	{/if}
</section>

<Card.Root class="mt-6 gap-3 py-4">
	<Card.Header>
		<Card.Title>{m.conversation_admin_lifecycle_title()}</Card.Title>
		<Card.Description>
			{data.conversation.status === 'draft'
				? m.conversation_admin_lifecycle_draft_description()
				: data.conversation.status === 'open'
					? m.conversation_admin_lifecycle_open_description()
					: data.conversation.status === 'closed'
						? m.conversation_admin_lifecycle_closed_description()
						: m.conversation_admin_lifecycle_archived_description()}
		</Card.Description>
	</Card.Header>
	{#if data.conversationPermissions.canPublish && data.conversation.status !== 'archived'}
		<Card.Content class="space-y-4">
			{#if form?.lifecycleMessage}
				<p class="text-sm text-destructive" role="alert">{form.lifecycleMessage}</p>
			{/if}
			<div class="flex flex-wrap gap-2">
				{#if data.conversation.status === 'draft'}
					<Button type="button" variant="outline" onclick={() => (confirmingLifecycle = 'open')}
						>{m.conversation_admin_lifecycle_open_action()}</Button
					>
					<Button type="button" variant="outline" onclick={() => (confirmingLifecycle = 'close')}
						>{m.conversation_admin_lifecycle_close_action()}</Button
					>
				{:else if data.conversation.status === 'open'}
					<Button type="button" variant="outline" onclick={() => (confirmingLifecycle = 'close')}
						>{m.conversation_admin_lifecycle_close_action()}</Button
					>
					<Button type="button" variant="outline" onclick={() => (confirmingLifecycle = 'draft')}
						>{m.conversation_admin_lifecycle_draft_action()}</Button
					>
				{:else if data.conversation.status === 'closed'}
					<Button type="button" variant="outline" onclick={() => (confirmingLifecycle = 'open')}
						>{m.conversation_admin_lifecycle_reopen_action()}</Button
					>
				{/if}
			</div>
		</Card.Content>
	{/if}
</Card.Root>

{#if lifecycleConfirmation && confirmingLifecycle}
	<Dialog.Root
		open={true}
		onOpenChange={(open) => {
			if (!open) confirmingLifecycle = null;
		}}
	>
		<Dialog.Content class="sm:max-w-md" showCloseButton={false}>
			<Dialog.Header>
				<Dialog.Title>{lifecycleConfirmation.title}</Dialog.Title>
				<Dialog.Description>{lifecycleConfirmation.description}</Dialog.Description>
			</Dialog.Header>
			<Dialog.Footer>
				<Button type="button" variant="outline" onclick={() => (confirmingLifecycle = null)}
					>{m.organization_admin_cancel()}</Button
				>
				<form method="POST" action="?/{confirmingLifecycle}" use:enhance={handleLifecycle}>
					{@render lifecycleVersion()}
					<Button type="submit">{lifecycleConfirmation.confirmLabel}</Button>
				</form>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
{/if}

<section
	class="mt-6 rounded-xl border bg-muted/20 px-4 py-3"
	aria-label={m.organization_admin_conversation_summary()}
>
	<dl class="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
		{#each [{ label: m.organization_admin_table_statements(), value: data.conversation.statementCount }, { label: m.organization_admin_pending_review(), value: data.conversation.pendingStatementCount }, { label: m.organization_admin_votes(), value: data.conversation.voteCount }, { label: m.organization_admin_activity_metric_participants(), value: data.conversation.participantCount }] as counter (counter.label)}
			<div>
				<dt class="text-xs text-muted-foreground">{counter.label}</dt>
				<dd class="mt-1 text-xl font-semibold tabular-nums">{formatNumber(counter.value)}</dd>
			</div>
		{/each}
	</dl>
</section>

<Card.Root class="mt-6">
	<Card.Header>
		<Card.Title>{m.organization_admin_activity_title()}</Card.Title>
		<Card.Description class="mt-1">
			{m.organization_admin_activity_description()}
		</Card.Description>
		<div
			class="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
		>
			<ToggleGroup.Root
				type="single"
				size="sm"
				spacing={1}
				class="grid w-full grid-cols-3 rounded-lg border bg-muted/40 p-0.5 sm:flex sm:w-fit sm:self-start"
				aria-label={m.organization_admin_activity_metrics_label()}
				bind:value={
					() => activityMetric,
					(value) => {
						if (activityMetrics.includes(value as ActivityMetric)) {
							activityMetric = value as ActivityMetric;
						}
					}
				}
			>
				{#each activityMetrics as metric (metric)}
					<ToggleGroup.Item
						value={metric}
						class="h-auto min-w-0 flex-col gap-0 rounded-md px-2 py-1 text-xs text-muted-foreground data-[state=on]:bg-background data-[state=on]:text-foreground data-[state=on]:shadow-xs sm:h-7 sm:flex-row sm:gap-1.5 sm:px-2.5 sm:py-0"
					>
						{activityMetricLabel(metric)}
						<span class="text-muted-foreground tabular-nums">
							{formatNumber(latestActivity ? activityValue(latestActivity, metric, 'all') : 0)}
						</span>
					</ToggleGroup.Item>
				{/each}
			</ToggleGroup.Root>
			{#if activityBreakdownAvailable}
				<div
					class="flex flex-wrap items-center gap-2"
					role="group"
					aria-label={m.organization_admin_activity_series_label()}
				>
					{#each activitySeries as series (series)}
						{@const visible = visibleActivitySeries.includes(series)}
						{@const style = activitySeriesStyles[series]}
						<Button
							type="button"
							size="xs"
							variant="outline"
							class={visible ? '' : 'text-muted-foreground'}
							aria-pressed={visible}
							onclick={() => toggleActivitySeries(series)}
						>
							<svg
								class="h-2 w-4 shrink-0 {visible ? '' : 'opacity-30'}"
								viewBox="0 0 16 8"
								aria-hidden="true"
							>
								<line
									x1="1"
									x2="15"
									y1="4"
									y2="4"
									class={style.stroke}
									stroke-width={style.width}
									stroke-dasharray={style.dash ? '4 2' : undefined}
									stroke-linecap="round"
								/>
							</svg>
							{activitySeriesLabel(series)}
							<span class="tabular-nums {visible ? 'text-muted-foreground' : ''}">
								{formatNumber(
									latestActivity ? activityValue(latestActivity, activityMetric, series) : 0
								)}
							</span>
						</Button>
					{/each}
				</div>
			{/if}
		</div>
		{#if activityMetricHasBreakdown(activityMetric)}
			<p class="mt-2 text-xs text-muted-foreground">
				{data.clusteringPublished
					? m.organization_admin_activity_breakdown_help()
					: m.organization_admin_activity_breakdown_unavailable()}
			</p>
		{/if}
	</Card.Header>
	<Card.Content>
		{#if activityTimeline.length > 1}
			<div class="h-72 w-full" aria-label={m.organization_admin_activity_chart_label()}>
				<LayerCake
					data={activityTimeline}
					x="at"
					xDomain={activityTimeDomain}
					padding={{ top: 26, right: 16, bottom: 30, left: 40 }}
				>
					<Svg label={m.organization_admin_activity_chart_label()}>
						<ConversationActivityChart metric={activityMetric} series={chartSeries} />
					</Svg>
				</LayerCake>
			</div>
		{:else}
			<div
				class="flex h-40 items-center justify-center rounded-xl border border-dashed text-center text-sm text-muted-foreground"
			>
				{m.organization_admin_activity_empty()}
			</div>
		{/if}
	</Card.Content>
</Card.Root>

{#if data.conversationPermissions.canModerate}
	<Card.Root class="mt-6">
		<Card.Header>
			<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
				<div>
					<Card.Title>{m.organization_admin_review_title()}</Card.Title>

					<Card.Description class="mt-1">
						{m.organization_admin_review_description()}
					</Card.Description>
				</div>
				{#if pendingStatements.length > 0}
					<span
						class="shrink-0 rounded-full border bg-background px-2.5 py-1 text-xs font-medium tabular-nums"
					>
						{formatNumber((queueIndex % pendingStatements.length) + 1)}/{formatNumber(
							pendingStatements.length
						)}
					</span>
				{/if}
			</div>
		</Card.Header>
		<Card.Content>
			{#if form?.message}
				<p
					class="mb-5 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
					role="alert"
				>
					{form.message}
				</p>
			{/if}

			{#if currentStatement}
				<div class="relative pb-2 pr-2">
					<div
						class="absolute inset-0 translate-x-2 translate-y-2 rounded-2xl border bg-muted/45"
					></div>
					<article class="relative overflow-hidden rounded-2xl border bg-background shadow-sm">
						<div class="p-6 sm:p-8">
							<div class="flex items-center justify-between gap-4">
								<div class="flex items-center gap-3">
									<span
										class="flex size-9 items-center justify-center rounded-full bg-[#f2cb05] text-black"
									>
										<MessageSquareQuoteIcon class="size-4" />
									</span>
									<span class="text-sm font-semibold text-muted-foreground tabular-nums">
										#{currentStatement.number}
									</span>
								</div>
								<p class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
									{m.organization_admin_submitted_date({
										date: formatDate(currentStatement.createdAt)
									})}
								</p>
							</div>
							<p
								class="mt-6 max-w-4xl text-xl leading-8 font-semibold tracking-tight sm:text-2xl sm:leading-9"
							>
								{currentStatement.body}
							</p>
							<div class="mt-4">
								<StatementModerationBadge
									moderation={currentStatement.moderation}
									reviewed={false}
								/>
							</div>
							<div class="mt-6 flex items-center gap-3 border-t pt-5">
								{#if currentStatement.author}
									<UserAvatar
										seed={resolveAvatarSeed({
											id: currentStatement.author.userId,
											avatarSeed: currentStatement.author.avatarSeed
										})}
										image={currentStatement.author.image}
										class="size-9"
									/>
								{:else}
									<span
										class="flex size-9 items-center justify-center rounded-full bg-muted text-xs font-semibold"
									>
										P
									</span>
								{/if}
								<div class="min-w-0">
									<p class="truncate text-sm font-medium">
										{currentStatement.author?.name ?? m.organization_admin_anonymous_participant()}
									</p>
									{#if currentStatement.author?.email}
										<p class="truncate text-xs text-muted-foreground">
											{currentStatement.author.email}
										</p>
									{:else}
										<p class="text-xs text-muted-foreground">
											{m.organization_admin_participant_contribution()}
										</p>
									{/if}
								</div>
							</div>
						</div>

						{#if rejecting}
							<form
								method="POST"
								action="?/reject"
								use:enhance={handleModeration}
								class="grid gap-3 border-t bg-destructive/3 p-6 sm:px-8"
							>
								<input type="hidden" name="statementId" value={currentStatement.id} />
								<input type="hidden" name="rejectionType" value={rejectionType} />
								<div>
									<p class="text-sm font-semibold">{m.organization_admin_reject_question()}</p>
									<p class="mt-0.5 text-xs text-muted-foreground">
										{m.conversation_admin_moderation_choose_reason()}
										{#if currentStatement.moderation?.status === 'complete' && currentStatement.moderation.verdict !== 'ok'}
											{m.organization_admin_moderation_ai_suggested_reason()}
										{/if}
									</p>
								</div>
								<div
									class="flex flex-wrap gap-2"
									role="group"
									aria-label={m.conversation_admin_moderation_reason_label()}
								>
									{#each predefinedStatementRejections as reason (reason.type)}
										<Button
											type="button"
											size="sm"
											variant={rejectionType === reason.type ? 'default' : 'outline'}
											aria-pressed={rejectionType === reason.type}
											onclick={() => (rejectionType = reason.type)}
										>
											{rejectionLabels[reason.type]()}
										</Button>
									{/each}
									<Button
										type="button"
										size="sm"
										variant={rejectionType === 'other' ? 'default' : 'outline'}
										aria-pressed={rejectionType === 'other'}
										onclick={() => (rejectionType = 'other')}
									>
										{m.conversation_admin_moderation_other()}
									</Button>
								</div>
								{#if rejectionType === 'other'}
									<label for="rejection-comment" class="text-sm font-medium"
										>{m.conversation_admin_moderation_comment()}</label
									>
									<Textarea
										id="rejection-comment"
										name="rejectionComment"
										placeholder={m.organization_admin_reject_placeholder()}
										maxlength={2000}
										required
										class="min-h-24 bg-background"
									/>
								{/if}
								<div class="mt-1 flex flex-wrap justify-end gap-2">
									<Button type="button" variant="outline" onclick={() => (rejecting = false)}>
										{m.organization_admin_cancel()}
									</Button>
									<Button type="submit" variant="destructive">
										<XIcon data-icon="inline-start" />
										{m.organization_admin_reject_statement()}
									</Button>
								</div>
							</form>
						{:else}
							<div
								class="flex flex-col-reverse gap-3 border-t bg-muted/10 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
							>
								<Button type="button" variant="ghost" onclick={openReject}>
									<XIcon data-icon="inline-start" />
									{m.organization_admin_reject()}
								</Button>
								<div class="flex gap-2">
									<Button
										type="button"
										variant="outline"
										disabled={pendingStatements.length < 2}
										onclick={skipStatement}
									>
										{m.organization_admin_skip()}
										<ChevronRightIcon data-icon="inline-end" />
									</Button>
									<form method="POST" action="?/approve" use:enhance={handleModeration}>
										<input type="hidden" name="statementId" value={currentStatement.id} />
										<Button type="submit" class="min-w-28">
											<CheckIcon data-icon="inline-start" />
											{m.organization_admin_approve()}
										</Button>
									</form>
								</div>
							</div>
						{/if}
					</article>
				</div>
			{:else}
				<div
					class="flex flex-col items-center rounded-2xl border border-dashed px-6 py-12 text-center"
				>
					<span class="flex size-10 items-center justify-center rounded-full bg-muted">
						<CheckIcon class="size-5 text-muted-foreground" />
					</span>
					<p class="mt-3 font-semibold">{m.organization_admin_review_clear()}</p>
					<p class="mt-1 text-sm text-muted-foreground">
						{m.organization_admin_review_empty()}
					</p>
				</div>
			{/if}
		</Card.Content>
	</Card.Root>
{/if}

<Card.Root class="mt-6">
	<Card.Header>
		<Card.Title>{m.organization_admin_configuration_title()}</Card.Title>
		<Card.Description>{m.organization_admin_configuration_description()}</Card.Description>
	</Card.Header>
	<Card.Content>
		<dl class="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
			<div>
				<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					{m.organization_admin_table_access()}
				</dt>
				<dd class="mt-1 text-sm font-medium">{accessLabel(data.conversation.accessMode)}</dd>
			</div>
			<div>
				<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					{m.organization_admin_language()}
				</dt>
				<dd class="mt-1 text-sm font-medium">
					{languageName(data.conversation.defaultLanguage)}
				</dd>
			</div>
			<div>
				<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					{m.organization_admin_authentication()}
				</dt>
				<dd class="mt-1 text-sm font-medium">
					{data.conversation.authenticationRequired
						? m.organization_admin_required()
						: m.organization_admin_not_required()}
				</dd>
			</div>
			<div>
				<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					{m.conversation_admin_overview_voting_buttons()}
				</dt>
				<dd class="mt-1 text-sm font-medium">{votingButtonConfigurationLabel}</dd>
				{#if missingVotingButtonLanguageCount > 0}
					<p class="mt-1 text-xs text-amber-700">
						{missingVotingButtonLanguageCount === 1
							? m.conversation_admin_overview_voting_missing_one()
							: m.conversation_admin_overview_voting_missing_many({
									count: missingVotingButtonLanguageCount
								})}
					</p>
				{/if}
			</div>
			<div>
				<dt class="text-xs font-medium tracking-wide text-muted-foreground uppercase">
					{m.organization_admin_updated()}
				</dt>
				<dd class="mt-1 text-sm font-medium">
					<time datetime={data.conversation.updatedAt}
						>{formatDate(data.conversation.updatedAt)}</time
					>
				</dd>
			</div>
		</dl>
	</Card.Content>
</Card.Root>

{#if data.permissions.canReadSources}
	<Card.Root class="mt-6">
		<Card.Header>
			<Card.Title>{m.conversation_admin_source_summary_title()}</Card.Title>
			<Card.Description>{m.conversation_admin_source_summary_description()}</Card.Description>
		</Card.Header>
		<Card.Content>
			{#if data.sourceSummary.length === 0}
				<p class="text-sm text-muted-foreground">
					{m.conversation_admin_source_summary_empty()}
				</p>
			{:else}
				<div class="overflow-x-auto rounded-md border">
					<Table.Root>
						<Table.Header>
							<Table.Row>
								<Table.Head>{m.conversation_admin_source_summary_source()}</Table.Head>
								<Table.Head class="text-right"
									>{m.conversation_admin_source_summary_arrived()}</Table.Head
								>
								<Table.Head class="text-right"
									>{m.conversation_admin_source_summary_new()}</Table.Head
								>
								<Table.Head class="text-right"
									>{m.conversation_admin_source_summary_existing()}</Table.Head
								>
								<Table.Head class="text-right"
									>{m.conversation_admin_source_summary_voters()}</Table.Head
								>
								<Table.Head class="text-right"
									>{m.conversation_admin_source_summary_votes()}</Table.Head
								>
							</Table.Row>
						</Table.Header>
						<Table.Body>
							{#each data.sourceSummary as source (source.sourceId)}
								<Table.Row>
									<Table.Cell>
										<div class="flex items-center gap-2">
											<div>
												<p class="font-medium">{source.name}</p>
												<code class="text-xs text-muted-foreground">{source.slug}</code>
											</div>
											<Badge variant={source.status === 'active' ? 'default' : 'secondary'}>
												{source.status === 'active'
													? m.organization_sources_active()
													: m.organization_sources_disabled()}
											</Badge>
										</div>
									</Table.Cell>
									<Table.Cell class="text-right tabular-nums"
										>{formatNumber(source.arrivedParticipants)}</Table.Cell
									>
									<Table.Cell class="text-right tabular-nums"
										>{formatNumber(source.newParticipants)}</Table.Cell
									>
									<Table.Cell class="text-right tabular-nums"
										>{formatNumber(source.arrivedParticipants - source.newParticipants)}</Table.Cell
									>
									<Table.Cell class="text-right tabular-nums"
										>{formatNumber(source.votingParticipants)}</Table.Cell
									>
									<Table.Cell class="text-right tabular-nums"
										>{formatNumber(source.validVotes)}</Table.Cell
									>
								</Table.Row>
							{/each}
						</Table.Body>
					</Table.Root>
				</div>
				<p class="mt-3 text-xs text-muted-foreground">
					{m.conversation_admin_source_summary_help()}
				</p>
			{/if}
		</Card.Content>
	</Card.Root>
{/if}
