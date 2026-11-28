<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import type { SubmitFunction } from '@sveltejs/kit';
	import * as Dialog from '$lib/components/ui/dialog';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { conversationReportPath } from '$lib/conversation-report';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	let submitting = $state(false);
	let editing = $state<string | null>(null);
	let copyStatus = $state<string | null>(null);
	let copyFailed = $state<string | null>(null);
	const canEdit = $derived(data.conversationPermissions.canEditReport);
	const reportPath = (locator: string) =>
		conversationReportPath(data.organization.slug, data.conversation.slug, locator);
	const reportUrl = (locator: string) => new URL(reportPath(locator), page.url.origin).toString();
	const formatDate = (value: string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
			new Date(value)
		);
	const reportStatus = (report: (typeof data.reports)[number]) => {
		if (report.renderMode === 'canonical') return m.conversation_admin_reports_status_canonical();
		if (!report.lastSuccessfulAt)
			return report.lastErrorCode
				? m.conversation_admin_reports_status_failed()
				: m.conversation_admin_reports_status_preparing();
		if (report.isRefreshing) return m.conversation_admin_reports_status_refreshing();
		return report.lastErrorCode
			? m.conversation_admin_reports_status_failed()
			: m.conversation_admin_reports_status_ready();
	};
	const enhanceMutation: SubmitFunction = ({ cancel }) => {
		if (submitting) {
			cancel();
			return;
		}
		submitting = true;
		return async ({ result, update }) => {
			try {
				await update({ reset: false });
				if (result.type === 'success') editing = null;
				if (result.type === 'failure' && result.data?.code === 'stale') await invalidateAll();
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

<section class="mt-8 grid gap-5" aria-labelledby="reports-title">
	<header class="flex flex-wrap items-center justify-between gap-3">
		<h2 id="reports-title" class="text-2xl font-semibold">
			{m.conversation_admin_reports_title()}
		</h2>
		{#if canEdit}<div class="flex flex-wrap gap-2">
				<form method="POST" action="?/create" use:enhance={enhanceMutation}>
					<Button type="submit" variant="outline" disabled={submitting}
						>{m.conversation_admin_reports_create_title()}</Button
					>
				</form>
				<Button
					href={`/o/${data.organization.slug}/admin/conversations/${data.conversation.slug}/report`}
					>{m.conversation_analysis_workspace_open_analysis()}</Button
				>
			</div>{/if}
	</header>
	{#if form?.message && !editing}<p role="alert" class="text-sm text-destructive">
			{form.message}
		</p>{/if}
	{#if !data.reports.length}<p
			class="rounded-lg border border-dashed p-6 text-sm text-muted-foreground"
		>
			{m.conversation_admin_reports_empty()}
		</p>{/if}
	<ul class="grid gap-3">
		{#each data.reports as report (report.id)}
			<li class="rounded-lg border p-4">
				<div class="flex flex-wrap items-start justify-between gap-4">
					<div class="grid gap-2">
						<h3 class="font-semibold">
							{report.name || `${formatDate(report.createdAt)} · …${report.locator.slice(-8)}`}
						</h3>
						<div class="flex flex-wrap items-center gap-2">
							<Badge variant="secondary"
								>{report.visibility === 'public'
									? m.conversation_admin_reports_visibility_public()
									: m.conversation_admin_reports_visibility_private()}</Badge
							>
							<Badge variant="outline">{reportStatus(report)}</Badge>
							{#if report.isAmbassadorReport}
								<Badge variant="outline">{m.conversation_admin_reports_ambassador_badge()}</Badge>
							{/if}
							<span class="text-xs text-muted-foreground"
								>{m.conversation_admin_reports_revision({
									revision: report.configurationRevision
								})}</span
							>
						</div>
						<p class="text-xs text-muted-foreground">
							{m.conversation_admin_reports_created_at({ date: formatDate(report.createdAt) })} · {m.conversation_admin_reports_configuration_counts(
								{ sources: report.selectedSourceCount, statements: report.statementWeightCount }
							)}
						</p>
						{#if report.lastSuccessfulAt}<p class="text-xs text-muted-foreground">
								{m.conversation_admin_reports_last_generated({
									date: formatDate(report.lastSuccessfulAt)
								})}
							</p>{/if}
					</div>
					<div class="flex flex-wrap gap-2">
						<Button variant="outline" href={reportPath(report.locator)} target="_blank"
							>{m.conversation_admin_reports_open()}</Button
						>
						<Button variant="outline" onclick={() => copyReportUrl(report.locator)}
							>{copyStatus === report.locator
								? m.conversation_admin_reports_copied()
								: m.conversation_admin_reports_copy_link()}</Button
						>
						{#if canEdit}
							<Dialog.Root
								open={editing === report.id}
								onOpenChange={(open) => (editing = open ? report.id : null)}
							>
								<Dialog.Trigger
									disabled={submitting}
									class="rounded-md border px-3 text-sm font-medium"
									>{m.conversation_analysis_workspace_edit()}</Dialog.Trigger
								>
								<Dialog.Content>
									<Dialog.Header
										><Dialog.Title>{m.conversation_analysis_workspace_edit_title()}</Dialog.Title
										><Dialog.Description
											>{m.conversation_analysis_workspace_edit_description()}</Dialog.Description
										></Dialog.Header
									>
									<form
										method="POST"
										action="?/edit"
										use:enhance={enhanceMutation}
										class="grid gap-4"
									>
										<input type="hidden" name="reportId" value={report.id} /><input
											type="hidden"
											name="expectedUpdatedAt"
											value={report.updatedAt}
										/>
										<div class="grid gap-2">
											<label for={`name-${report.id}`}
												>{m.conversation_analysis_workspace_name()}</label
											><Input
												id={`name-${report.id}`}
												name="name"
												value={report.name ?? ''}
												maxlength={200}
												disabled={submitting}
											/>
										</div>
										<div class="grid gap-2">
											<label for={`visibility-${report.id}`}
												>{m.conversation_admin_reports_visibility_label()}</label
											><select
												id={`visibility-${report.id}`}
												name="visibility"
												class="rounded-md border bg-background p-2"
												value={report.visibility}
												disabled={submitting}
												><option value="public"
													>{m.conversation_admin_reports_visibility_public()}</option
												><option value="private"
													>{m.conversation_admin_reports_visibility_private()}</option
												></select
											>
										</div>
										<fieldset disabled={submitting} class="grid gap-2">
											<legend>{m.conversation_analysis_workspace_optional_output()}</legend>
											<p class="text-sm text-muted-foreground">
												{m.conversation_analysis_workspace_publication_guidance()}
											</p>
											{#each data.outputCards as card (card.id)}<label
													class="flex items-center gap-2"
													><input
														type="checkbox"
														name="outputCardIds"
														value={card.id}
														checked={report.outputCardIds.includes(card.id)}
													/>{card.title ||
														m.conversation_analysis_workspace_card_number({
															number: card.number
														})}</label
												>{/each}
										</fieldset>
										{#if form?.message && 'reportId' in form && form.reportId === report.id}<p
												role="alert"
												class="text-destructive"
											>
												{form.message}
											</p>{/if}
										<Dialog.Footer
											><Button
												type="button"
												variant="outline"
												onclick={() => (editing = null)}
												disabled={submitting}>{m.conversation_analysis_workspace_cancel()}</Button
											><Button type="submit" disabled={submitting}
												>{m.conversation_analysis_workspace_save_changes()}</Button
											></Dialog.Footer
										>
									</form>
								</Dialog.Content>
							</Dialog.Root>
							<form
								method="POST"
								action="?/delete"
								use:enhance={({ cancel, ...submission }) => {
									if (!confirm(m.conversation_admin_reports_delete_final())) {
										cancel();
										return;
									}
									return enhanceMutation({ cancel, ...submission });
								}}
							>
								<input type="hidden" name="reportId" value={report.id} /><input
									type="hidden"
									name="expectedUpdatedAt"
									value={report.updatedAt}
								/><Button type="submit" variant="destructive" disabled={submitting}
									>{m.conversation_admin_reports_delete_action()}</Button
								>
							</form>
						{/if}
					</div>
				</div>
				{#if copyFailed === report.locator}<div class="mt-3 grid gap-2">
						<p role="alert">{m.conversation_admin_reports_copy_failed()}</p>
						<Input
							readonly
							value={reportUrl(report.locator)}
							aria-label={m.conversation_analysis_workspace_link_label()}
							onclick={(event) => event.currentTarget.select()}
						/>
					</div>{/if}
			</li>
		{/each}
	</ul>
</section>
