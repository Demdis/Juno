<script lang="ts">
	import * as Card from '$lib/components/ui/card';
	import * as m from '$lib/paraglide/messages';
	import { getLocale } from '$lib/paraglide/runtime';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const formatNumber = (value: number) => new Intl.NumberFormat(getLocale()).format(value);
	const publishedStatements = $derived(
		Math.max(0, data.conversation.statementCount - data.conversation.pendingStatementCount)
	);
</script>

<div class="mt-8">
	<header>
		<p class="text-sm font-medium text-muted-foreground">
			{m.organization_admin_conversation_navigation_label()}
		</p>
		<h2 class="mt-1 text-2xl font-semibold tracking-tight">
			{m.organization_admin_report_title()}
		</h2>
		<p class="mt-2 text-sm text-muted-foreground">
			{m.organization_admin_report_description()}
		</p>
	</header>

	<section
		class="mt-6 grid gap-4 sm:grid-cols-3"
		aria-label={m.organization_admin_report_summary()}
	>
		<Card.Root>
			<Card.Header class="pb-2"
				><Card.Description>{m.organization_admin_votes_recorded()}</Card.Description></Card.Header
			>
			<Card.Content
				><p class="text-3xl font-semibold tabular-nums">
					{formatNumber(data.conversation.voteCount)}
				</p></Card.Content
			>
		</Card.Root>
		<Card.Root>
			<Card.Header class="pb-2"
				><Card.Description>{m.organization_admin_table_statements()}</Card.Description></Card.Header
			>
			<Card.Content
				><p class="text-3xl font-semibold tabular-nums">
					{formatNumber(data.conversation.statementCount)}
				</p></Card.Content
			>
		</Card.Root>
		<Card.Root>
			<Card.Header class="pb-2"
				><Card.Description>{m.organization_admin_published_statements()}</Card.Description
				></Card.Header
			>
			<Card.Content
				><p class="text-3xl font-semibold tabular-nums">
					{formatNumber(publishedStatements)}
				</p></Card.Content
			>
		</Card.Root>
	</section>

	<Card.Root class="mt-6 border-dashed">
		<Card.Header>
			<Card.Title>{m.organization_admin_analysis_coming()}</Card.Title>
			<Card.Description>
				{m.organization_admin_analysis_description()}
			</Card.Description>
		</Card.Header>
	</Card.Root>
</div>
