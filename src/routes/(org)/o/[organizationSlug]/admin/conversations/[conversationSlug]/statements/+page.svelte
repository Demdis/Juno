<script lang="ts">
	import { resolve } from '$app/paths';
	import { Badge, type BadgeVariant } from '$lib/components/ui/badge';
	import StatementModerationBadge from '$lib/components/statement-moderation-badge.svelte';
	import * as Table from '$lib/components/ui/table';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import { statementRejectionLabel } from '$lib/statement-moderation';
	import StatementModerationControls from './statement-moderation-controls.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let selectedStatus = $state<'all' | 'draft' | 'published' | 'rejected' | 'archived'>('all');

	const statuses = $derived([
		{
			value: 'all' as const,
			label: m.organization_admin_status_all(),
			count: data.statements.length
		},
		...(['draft', 'published', 'rejected', 'archived'] as const).map((status) => ({
			value: status,
			label:
				status === 'draft'
					? m.organization_statement_filter_pending()
					: status === 'rejected'
						? m.organization_statement_filter_rejected()
						: status === 'published'
							? m.organization_statement_filter_published()
							: m.organization_statement_filter_archived(),
			count: data.statements.filter((statement) => statement.status === status).length
		}))
	]);
	const filteredStatements = $derived(
		data.statements.filter(
			(statement) => selectedStatus === 'all' || statement.status === selectedStatus
		)
	);
	const statusLabel = (status: string) =>
		status === 'draft'
			? m.organization_statement_status_pending()
			: status === 'rejected'
				? m.organization_statement_status_denied()
				: status === 'published'
					? m.organization_statement_status_published()
					: m.organization_statement_status_archived();
	const statusVariant = (status: string): BadgeVariant =>
		status === 'published' ? 'default' : status === 'draft' ? 'secondary' : 'outline';
	const formatDate = (value: string) =>
		new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' }).format(new Date(value));
	const newStatementHref = $derived(
		resolve(
			`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/statements/new` as `/o/${string}/admin/conversations/${string}/statements/new`
		)
	);
	const statementHref = (statementId: string) =>
		`/o/${encodeURIComponent(data.organization.slug)}/admin/conversations/${encodeURIComponent(data.conversation.slug)}/statements/${encodeURIComponent(statementId)}` as `/o/${string}/admin/conversations/${string}/statements/${string}`;
</script>

<div class="mt-8 min-w-0 max-w-full">
	<header class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="text-sm font-medium text-muted-foreground">
				{m.organization_admin_conversation_navigation_label()}
			</p>
			<h2 class="mt-1 text-2xl font-semibold tracking-tight">
				{m.organization_admin_statements_title()}
			</h2>
			<p class="mt-2 text-sm text-muted-foreground">
				{m.organization_admin_statements_description()}
			</p>
		</div>
		{#if data.conversationPermissions.canCreateStatements}
			<a
				href={newStatementHref}
				class="rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-85 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				{m.organization_admin_add_statement_action()}
			</a>
		{/if}
	</header>

	<div class="mt-6 flex flex-wrap gap-2" aria-label={m.organization_admin_filter_statements()}>
		{#each statuses as status (status.value)}
			<button
				type="button"
				aria-pressed={selectedStatus === status.value}
				class="rounded-full border px-3 py-1 text-xs font-medium transition-colors hover:bg-muted aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-background"
				onclick={() => (selectedStatus = status.value)}
			>
				{status.label}
				{status.count}
			</button>
		{/each}
	</div>

	<div
		class="statement-inventory mt-4 min-w-0 max-w-full rounded-xl border bg-background shadow-sm"
	>
		<Table.Root class="table-fixed min-w-[56rem]">
			<Table.Header class="bg-muted/50">
				<Table.Row>
					<Table.Head class="w-[8%]">
						<span aria-hidden="true">#</span>
						<span class="sr-only">{m.organization_admin_table_number()}</span>
					</Table.Head>
					<Table.Head class="w-[36%]">{m.organization_admin_table_statement()}</Table.Head>
					<Table.Head class="w-[14%]">{m.organization_admin_table_source()}</Table.Head>
					<Table.Head class="w-[26%]">{m.organization_admin_table_status()}</Table.Head>
					<Table.Head class="w-[16%]">{m.organization_admin_table_submitted()}</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body>
				{#each filteredStatements as statement, index (`${statement.id}-${index}`)}
					<Table.Row class="transition-colors hover:bg-muted/35">
						<Table.Cell class="text-muted-foreground tabular-nums">
							<a href={resolve(statementHref(statement.id))} class="block hover:text-foreground">
								#{statement.number}
							</a>
						</Table.Cell>
						<Table.Cell class="max-w-0 whitespace-normal font-medium [overflow-wrap:anywhere]">
							<a
								href={resolve(statementHref(statement.id))}
								class="block rounded-sm hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
							>
								{statement.body}
								{#if statement.rejectionComment}
									<span class="mt-1 block text-xs font-normal text-destructive no-underline">
										{statement.rejectionType
											? `${statementRejectionLabel(statement.rejectionType)}: ${statement.rejectionComment}`
											: m.organization_admin_rejection_comment({
													comment: statement.rejectionComment
												})}
									</span>
								{/if}
							</a>
						</Table.Cell>
						<Table.Cell class="whitespace-normal text-muted-foreground [overflow-wrap:anywhere]">
							<a href={resolve(statementHref(statement.id))} class="block hover:text-foreground">
								{statement.authorName || m.organization_admin_participant()}
							</a>
						</Table.Cell>
						<Table.Cell class="whitespace-normal [overflow-wrap:anywhere]">
							<a href={resolve(statementHref(statement.id))} class="block">
								<Badge
									variant={statusVariant(statement.status)}
									class="max-w-full whitespace-normal capitalize"
								>
									{statusLabel(statement.status)}
								</Badge>
							</a>
							<div class="mt-1.5">
								<StatementModerationBadge
									moderation={statement.moderation}
									reviewed={statement.status !== 'draft'}
								/>
							</div>
							<div class="mt-3">
								<StatementModerationControls
									organizationSlug={data.organization.slug}
									conversationSlug={data.conversation.slug}
									statementId={statement.id}
									number={statement.number}
									status={statement.status}
									canModerate={data.conversationPermissions.canModerate}
								/>
							</div>
						</Table.Cell>
						<Table.Cell class="whitespace-normal text-muted-foreground">
							<a href={resolve(statementHref(statement.id))} class="block hover:text-foreground">
								<time datetime={statement.createdAt}>{formatDate(statement.createdAt)}</time>
							</a>
						</Table.Cell>
					</Table.Row>
				{:else}
					<Table.Row>
						<Table.Cell colspan={5} class="h-28 text-center text-muted-foreground">
							{m.organization_admin_no_statements()}
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>
	</div>
</div>

<style>
	/* Keep the shared badge intact elsewhere; inventory labels must fit their column. */
	.statement-inventory :global([data-slot='badge']) {
		max-width: 100%;
		white-space: normal;
		overflow-wrap: anywhere;
	}

	.statement-inventory :global(td > div),
	.statement-inventory :global(td span) {
		min-width: 0;
		max-width: 100%;
	}
</style>
