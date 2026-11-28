<script lang="ts">
	import {
		moderationVerdictBadgeLabel,
		statementModerationReasonLabel,
		type StatementModerationAssessmentView
	} from '$lib/statement-moderation';
	import * as m from '$lib/paraglide/messages';
	import { Badge, type BadgeVariant } from '$lib/components/ui/badge';

	interface Props {
		moderation: StatementModerationAssessmentView | null;
		reviewed: boolean;
	}

	const variantFor = (moderation: StatementModerationAssessmentView): BadgeVariant => {
		if (moderation.status === 'failed') return 'outline';
		return moderation.verdict === 'flagged'
			? 'destructive'
			: moderation.verdict === 'needs-review'
				? 'secondary'
				: 'outline';
	};

	let { moderation, reviewed }: Props = $props();
</script>

{#if moderation}
	{#if moderation.status === 'failed'}
		<Badge variant={variantFor(moderation)} title={moderation.error ?? undefined}>
			{m.organization_admin_moderation_ai_failed()}
		</Badge>
	{:else if moderation.verdict}
		<span class="inline-flex flex-wrap items-center gap-1.5">
			<Badge
				variant={variantFor(moderation)}
				title={m.organization_admin_moderation_ai_title({ model: moderation.model })}
			>
				{moderationVerdictBadgeLabel(moderation.verdict, reviewed ? 'historical' : 'advisory')}
			</Badge>
			{#if moderation.reasons.length > 0}
				<span class="text-xs text-muted-foreground">
					{moderation.reasons.map(statementModerationReasonLabel).join(', ')}
				</span>
			{/if}
		</span>
	{/if}
{:else}
	<span class="text-xs text-muted-foreground">
		{reviewed
			? m.organization_admin_moderation_ai_history_missing()
			: m.organization_admin_moderation_ai_pending()}
	</span>
{/if}
