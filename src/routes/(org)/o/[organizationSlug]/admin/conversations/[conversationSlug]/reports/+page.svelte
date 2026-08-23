<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import type { SubmitFunction } from '@sveltejs/kit';
	import CopyIcon from '@lucide/svelte/icons/copy';
	import ExternalLinkIcon from '@lucide/svelte/icons/external-link';
	import PlusIcon from '@lucide/svelte/icons/plus';
	import TrashIcon from '@lucide/svelte/icons/trash-2';
	import * as Card from '$lib/components/ui/card';
	import { conversationReportPath } from '$lib/conversation-report';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Textarea } from '$lib/components/ui/textarea';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let submitting = $state(false);
	let copyStatus = $state<string | null>(null);
	let copyFailed = $state<string | null>(null);
	let sourceSearch = $state('');
	let statementSearch = $state('');
	const canEdit = $derived(data.conversationPermissions.canEditReport);
	const reportPath = (locator: string) =>
		conversationReportPath(data.organization.slug, data.conversation.slug, locator);
	const reportUrl = (locator: string) => new URL(reportPath(locator), page.url.origin).toString();
	const formatDate = (value: string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
			new Date(value)
		);
	const submittedNewNote = $derived(
		form && 'internalNote' in form && !('reportId' in form) ? (form.internalNote ?? '') : ''
	);
	const noteValue = (reportId: string, persisted: string | null) =>
		form && 'reportId' in form && form.reportId === reportId && 'internalNote' in form
			? (form.internalNote ?? '')
			: (persisted ?? '');
	const sourceSelected = (report: (typeof data.reports)[number], sourceId: string) =>
		report.configuration?.sourceIds?.includes(sourceId) ?? false;
	const statementWeight = (report: (typeof data.reports)[number], statementId: string) =>
		report.configuration?.statementWeights?.find((weight) => weight.statementId === statementId)
			?.weight ?? 1;
	const matchesSearch = (value: string, search: string) =>
		value.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
	const reportStatus = (report: (typeof data.reports)[number]) => {
		if (report.renderMode === 'canonical') return m.conversation_admin_reports_status_canonical();
		if (!report.lastSuccessfulAt) {
			return report.lastErrorCode
				? m.conversation_admin_reports_status_failed()
				: m.conversation_admin_reports_status_preparing();
		}
		if (report.isRefreshing) return m.conversation_admin_reports_status_refreshing();
		if (report.lastErrorCode) return m.conversation_admin_reports_status_failed();
		return m.conversation_admin_reports_status_ready();
	};

	const enhanceMutation: SubmitFunction = ({ cancel }) => {
		if (submitting) {
			cancel();
			return;
		}
		submitting = true;
		return async ({ result, update }) => {
			try {
				await update();
				if (result.type === 'failure' && result.data?.code === 'stale') {
					await invalidateAll();
				}
			} finally {
				submitting = false;
			}
		};
	};

	async function copyReportUrl(locator: string) {
		try {
			await navigator.clipboard.writeText(reportUrl(locator));
			copyStatus = locator;
			copyFailed = null;
		} catch {
			copyStatus = null;
			copyFailed = locator;
		}
	}
</script>

<div class="mt-8">
	<header>
		<p class="text-sm font-medium text-muted-foreground">
			{m.organization_admin_conversation_navigation_label()}
		</p>
		<h2 class="mt-1 text-2xl font-semibold tracking-tight">
			{m.conversation_admin_reports_title()}
		</h2>
		<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
			{m.conversation_admin_reports_description()}
		</p>
	</header>

	{#if form?.message}
		<p
			class="mt-5 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
			role="alert"
		>
			{form.message}
		</p>
	{/if}

	{#if canEdit}
		<Card.Root class="mt-6">
			<Card.Header>
				<Card.Title>{m.conversation_admin_reports_create_title()}</Card.Title>
				<Card.Description>{m.conversation_admin_reports_create_description()}</Card.Description>
			</Card.Header>
			<Card.Content>
				<form method="POST" action="?/create" use:enhance={enhanceMutation} class="grid gap-4">
					<div class="grid gap-2">
						<label for="new-report-note" class="text-sm font-medium">
							{m.conversation_admin_reports_note_label()}
						</label>
						<Textarea
							id="new-report-note"
							name="internalNote"
							maxlength={500}
							placeholder={m.conversation_admin_reports_note_placeholder()}
							value={submittedNewNote}
							disabled={submitting}
						/>
						<p class="text-xs text-muted-foreground">
							{m.conversation_admin_reports_note_hint()}
						</p>
					</div>
					<div class="grid gap-2 sm:max-w-xs">
						<label for="new-report-visibility" class="text-sm font-medium">
							{m.conversation_admin_reports_visibility_label()}
						</label>
						<select
							id="new-report-visibility"
							name="visibility"
							disabled={submitting}
							class="h-9 rounded-md border border-input bg-background px-3 text-sm shadow-xs focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
						>
							<option value="public">{m.conversation_admin_reports_visibility_public()}</option>
							<option value="private">{m.conversation_admin_reports_visibility_private()}</option>
						</select>
					</div>
					<div>
						<Button type="submit" disabled={submitting}>
							<PlusIcon data-icon="inline-start" />{m.conversation_admin_reports_create_action()}
						</Button>
					</div>
				</form>
			</Card.Content>
		</Card.Root>
	{/if}

	<section class="mt-6" aria-labelledby="report-links-title">
		<div class="flex items-center justify-between gap-4">
			<h3 id="report-links-title" class="text-lg font-semibold">
				{m.conversation_admin_reports_links_title()}
			</h3>
			<span class="text-sm text-muted-foreground">{data.reports.length}</span>
		</div>

		{#if data.reports.length === 0}
			<div
				class="mt-3 rounded-xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground"
			>
				{m.conversation_admin_reports_empty()}
			</div>
		{:else}
			<div class="mt-3 grid gap-4">
				{#each data.reports as report (report.id)}
					<Card.Root>
						<Card.Header>
							<div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
								<div>
									<div class="flex flex-wrap items-center gap-2">
										<Badge variant={report.visibility === 'public' ? 'default' : 'secondary'}>
											{report.visibility === 'public'
												? m.conversation_admin_reports_visibility_public()
												: m.conversation_admin_reports_visibility_private()}
										</Badge>
										<Badge variant="outline">
											{report.renderMode === 'canonical'
												? m.conversation_admin_reports_analysis_canonical()
												: m.conversation_admin_reports_analysis_custom()}
										</Badge>
										<Badge variant="outline">{reportStatus(report)}</Badge>
										<Badge variant="outline">
											{m.conversation_admin_reports_revision({
												revision: report.configurationRevision
											})}
										</Badge>
										<code class="text-xs text-muted-foreground">…{report.locator.slice(-8)}</code>
									</div>
									<Card.Description class="mt-2">
										{m.conversation_admin_reports_created_at({
											date: formatDate(report.createdAt)
										})}
										· {m.conversation_admin_reports_configuration_counts({
											sources: report.selectedSourceCount,
											statements: report.statementWeightCount
										})}
									</Card.Description>
									{#if report.lastSuccessfulAt}
										<p class="mt-1 text-xs text-muted-foreground">
											{m.conversation_admin_reports_last_generated({
												date: formatDate(report.lastSuccessfulAt)
											})}
										</p>
									{/if}
									<code class="mt-2 block max-w-2xl break-all text-xs text-muted-foreground">
										{reportUrl(report.locator)}
									</code>
									{#if copyFailed === report.locator}
										<p class="mt-2 text-xs text-destructive" role="alert">
											{m.conversation_admin_reports_copy_failed()}
										</p>
									{/if}
								</div>
								<div class="flex flex-wrap gap-2">
									<Button
										type="button"
										variant="outline"
										onclick={() => copyReportUrl(report.locator)}
									>
										<CopyIcon data-icon="inline-start" />
										{copyStatus === report.locator
											? m.conversation_admin_reports_copied()
											: m.conversation_admin_reports_copy_link()}
									</Button>
									<Button href={reportPath(report.locator)} target="_blank" variant="outline">
										{m.conversation_admin_reports_open()}
										<ExternalLinkIcon data-icon="inline-end" />
									</Button>
								</div>
							</div>
						</Card.Header>
						<Card.Content class="grid gap-5">
							{#if canEdit}
								<details class="rounded-lg border p-4">
									<summary class="cursor-pointer font-medium">
										{m.conversation_admin_reports_configuration_title()}
									</summary>
									<p class="mt-2 text-sm text-muted-foreground">
										{m.conversation_admin_reports_configuration_description()}
									</p>
									<form
										method="POST"
										action="?/configuration"
										use:enhance={enhanceMutation}
										class="mt-4 grid gap-5"
									>
										<input type="hidden" name="reportId" value={report.id} />
										<input type="hidden" name="expectedUpdatedAt" value={report.updatedAt} />
										<fieldset class="grid gap-2">
											<legend class="text-sm font-medium">
												{m.conversation_admin_reports_sources_label()}
											</legend>
											<p class="text-xs text-muted-foreground">
												{m.conversation_admin_reports_sources_empty_hint()}
											</p>
											<input
												type="search"
												placeholder={m.conversation_admin_reports_search_sources()}
												bind:value={sourceSearch}
												class="h-9 max-w-sm rounded-md border border-input bg-background px-3 text-sm"
											/>
											<div class="max-h-64 overflow-y-auto">
												<div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
													{#each data.configurationOptions?.sources ?? [] as source (source.id)}
														<label
															class:hidden={!matchesSearch(source.name, sourceSearch)}
															class="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
														>
															<input
																type="checkbox"
																name="sourceId"
																value={source.id}
																checked={sourceSelected(report, source.id)}
																disabled={submitting}
															/>
															<span>{source.name}</span>
															{#if source.status === 'disabled'}
																<Badge variant="secondary">
																	{m.conversation_admin_reports_source_disabled()}
																</Badge>
															{/if}
														</label>
													{/each}
												</div>
											</div>
										</fieldset>
										<fieldset class="grid gap-2">
											<legend class="text-sm font-medium">
												{m.conversation_admin_reports_weights_label()}
											</legend>
											<p class="text-xs text-muted-foreground">
												{m.conversation_admin_reports_weights_hint()}
											</p>
											<input
												type="search"
												placeholder={m.conversation_admin_reports_search_statements()}
												bind:value={statementSearch}
												class="h-9 max-w-sm rounded-md border border-input bg-background px-3 text-sm"
											/>
											<div class="max-h-80 divide-y overflow-y-auto rounded-md border">
												{#each data.configurationOptions?.statements ?? [] as statement, index (statement.id)}
													<label
														class:hidden={!matchesSearch(statement.body, statementSearch)}
														class="grid grid-cols-[1fr_6rem] items-center gap-3 px-3 py-2 text-sm"
													>
														<span class="line-clamp-2">{index + 1}. {statement.body}</span>
														<input
															type="number"
															name={`weight:${statement.id}`}
															min="0.01"
															max="10"
															step="0.01"
															value={statementWeight(report, statement.id)}
															disabled={submitting}
															aria-label={m.conversation_admin_reports_weight_aria({
																number: index + 1
															})}
															class="h-9 rounded-md border border-input bg-background px-3"
														/>
													</label>
												{/each}
											</div>
										</fieldset>
										<div>
											<Button type="submit" size="sm" disabled={submitting}>
												{m.conversation_admin_reports_save_configuration()}
											</Button>
										</div>
									</form>
								</details>

								<form
									method="POST"
									action="?/note"
									use:enhance={enhanceMutation}
									class="grid gap-2"
								>
									<input type="hidden" name="reportId" value={report.id} />
									<input type="hidden" name="expectedUpdatedAt" value={report.updatedAt} />
									<label for={`report-note-${report.id}`} class="text-sm font-medium">
										{m.conversation_admin_reports_note_label()}
									</label>
									<Textarea
										id={`report-note-${report.id}`}
										name="internalNote"
										maxlength={500}
										value={noteValue(report.id, report.internalNote)}
										disabled={submitting}
									/>
									<div>
										<Button type="submit" size="sm" variant="outline" disabled={submitting}>
											{m.conversation_admin_reports_save_note()}
										</Button>
									</div>
								</form>

								<div class="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
									<form method="POST" action="?/visibility" use:enhance={enhanceMutation}>
										<input type="hidden" name="reportId" value={report.id} />
										<input type="hidden" name="expectedUpdatedAt" value={report.updatedAt} />
										<input
											type="hidden"
											name="visibility"
											value={report.visibility === 'public' ? 'private' : 'public'}
										/>
										<Button type="submit" size="sm" variant="outline" disabled={submitting}>
											{report.visibility === 'public'
												? m.conversation_admin_reports_make_private()
												: m.conversation_admin_reports_make_public()}
										</Button>
									</form>
									<details class="text-sm">
										<summary class="cursor-pointer font-medium text-destructive">
											{m.conversation_admin_reports_delete()}
										</summary>
										<form
											method="POST"
											action="?/delete"
											use:enhance={enhanceMutation}
											class="mt-3 flex items-center gap-2"
										>
											<input type="hidden" name="reportId" value={report.id} />
											<input type="hidden" name="expectedUpdatedAt" value={report.updatedAt} />
											<span class="text-muted-foreground">
												{m.conversation_admin_reports_delete_final()}
											</span>
											<Button type="submit" size="sm" variant="destructive" disabled={submitting}>
												<TrashIcon
													data-icon="inline-start"
												/>{m.conversation_admin_reports_delete_action()}
											</Button>
										</form>
									</details>
								</div>
							{:else}
								<div>
									<p class="text-sm font-medium">{m.conversation_admin_reports_note_label()}</p>
									<p class="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">
										{report.internalNote ?? m.conversation_admin_reports_no_note()}
									</p>
								</div>
							{/if}
						</Card.Content>
					</Card.Root>
				{/each}
			</div>
		{/if}
	</section>

	<p class="sr-only" aria-live="polite">
		{copyStatus
			? m.conversation_admin_reports_link_copied()
			: copyFailed
				? m.conversation_admin_reports_copy_failed()
				: ''}
	</p>
</div>
