<script lang="ts">
	import { resolve } from '$app/paths';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import ExploratoryAnalysisForm from '../_components/ExploratoryAnalysisForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let restoration = $state(0);
	const root = $derived(
		resolve(
			`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/report` as `/o/${string}/admin/conversations/${string}/report`
		)
	);
	const reportsRoot = $derived(
		resolve(
			`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/reports` as `/o/${string}/admin/conversations/${string}/reports`
		)
	);
	const runHref = (runId: string) =>
		resolve(
			`${root}/runs/${encodeURIComponent(runId)}` as `/o/${string}/admin/conversations/${string}/report/runs/${string}`
		);
	const formatDate = (value: string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
			new Date(value)
		);
	const statusLabel = (status: string) =>
		({
			pending: m.conversation_admin_explore_status_queued(),
			dispatched: m.conversation_admin_explore_status_queued(),
			processing: m.conversation_admin_explore_status_processing(),
			succeeded: m.conversation_admin_explore_status_ready(),
			'insufficient-data': m.conversation_admin_explore_status_insufficient(),
			failed: m.conversation_admin_explore_status_failed()
		})[status] ?? status;
</script>

<div class="mt-8 space-y-6">
	<header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="text-sm font-medium text-muted-foreground">
				{m.conversation_admin_analysis_navigation()}
			</p>
			<h2 class="mt-1 text-2xl font-semibold tracking-tight">
				{m.conversation_admin_explore_title()}
			</h2>
			<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
				{m.conversation_admin_explore_description()}
			</p>
		</div>
		<div class="flex flex-wrap gap-2">
			{#if data.canEdit}
				<form method="POST" action={`${reportsRoot}?/create`}>
					<Button type="submit" variant="outline"
						>{m.conversation_admin_reports_create_title()}</Button
					>
				</form>
			{/if}
			<Button variant="outline" href={root}
				>{m.conversation_admin_explore_canonical_action()}</Button
			>
		</div>
	</header>

	{#if data.canEdit && data.configurationOptions}
		<!-- History must reset controls even when the validated values equal the last load.
		     Ordinary shallow edits and unrelated reads keep the existing controls/focus. -->
		{#key JSON.stringify([data.workspace, form, restoration])}
			<ExploratoryAnalysisForm
				sources={data.configurationOptions.sources}
				channels={data.configurationOptions.channels}
				statements={data.configurationOptions.statements}
				flowCards={data.configurationOptions.flowCards}
				initialConfiguration={form?.configuration ?? data.workspace.configuration}
				initialOutputCardIds={form?.outputCardIds ?? data.workspace.outputCardIds}
				message={form?.message}
				onrestored={() => restoration++}
			/>
		{/key}
	{/if}

	<Card.Root>
		<Card.Header>
			<Card.Title>{m.conversation_admin_explore_recent_title()}</Card.Title>
			<Card.Description>{m.conversation_admin_explore_recent_description()}</Card.Description>
		</Card.Header>
		<Card.Content>
			{#if data.runs.length === 0}
				<p class="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
					{m.conversation_admin_explore_empty()}
				</p>
			{:else}
				<div class="divide-y rounded-md border">
					{#each data.runs as run (run.id)}
						<a
							href={runHref(run.id)}
							class="flex flex-col gap-2 p-4 hover:bg-muted sm:flex-row sm:items-center sm:justify-between"
						>
							<div>
								<p class="font-medium">{statusLabel(run.status)}</p>
								<p class="text-sm text-muted-foreground">
									{m.conversation_admin_explore_run_counts({
										sources: run.selectedSourceCount,
										statements: run.statementWeightCount,
										voteVersion: run.targetVoteVersion
									})}
									{#if run.selectedChannelCount > 0}
										· {m.conversation_admin_explore_channel_count({
											count: run.selectedChannelCount
										})}
									{/if}
									{#if run.cardAnswerFilterCount > 0}
										· {m.conversation_admin_report_config_condition_count({
											count: run.cardAnswerFilterCount
										})}
									{/if}
								</p>
							</div>
							<time class="text-sm text-muted-foreground" datetime={run.requestedAt}
								>{formatDate(run.requestedAt)}</time
							>
						</a>
					{/each}
				</div>
			{/if}
		</Card.Content>
	</Card.Root>
</div>
