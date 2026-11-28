<script lang="ts">
	import * as m from '$lib/paraglide/messages';
	import type { AnalysisCardOutputRead } from '$lib/server/repositories/analysis-card-output';
	import { cohortPercentage } from './aggregate-card-output';

	let { output }: { output: AnalysisCardOutputRead } = $props();
</script>

{#if output.status === 'unavailable' || output.outputs.length || output.unavailableCardIds.length}
	<section
		aria-label={m.conversation_report_card_output_title()}
		class="mt-6 space-y-5 rounded-[28px] border border-border bg-card p-6 sm:p-8"
	>
		<h2 class="font-heading text-2xl">{m.conversation_report_card_output_title()}</h2>
		<p class="text-sm text-muted-foreground">
			{m.conversation_report_card_output_description()}
		</p>
		{#if output.status === 'available'}
			{#each output.outputs as aggregate (aggregate.card.id)}
				<article class="space-y-3 border-t border-border pt-5">
					<h3 class="text-lg font-medium">{aggregate.card.number}. {aggregate.card.prompt}</h3>
					<p class="text-sm">
						{m.conversation_report_card_output_counts({
							participants: aggregate.participantCount,
							submitted: aggregate.submittedCount,
							answered: aggregate.answeredCount
						})}
					</p>
					{#if aggregate.participantCount === 0}
						<p class="text-sm text-muted-foreground">
							{m.conversation_report_card_output_empty_cohort()}
						</p>
					{:else if aggregate.answeredCount === 0}
						<p class="text-sm text-muted-foreground">
							{m.conversation_report_card_output_empty_answers()}
						</p>
					{/if}
					<p class="text-sm text-muted-foreground">
						{m.conversation_report_card_output_denominator({ count: aggregate.participantCount })}
					</p>
					{#if aggregate.card.kind === 'multiple-select'}
						<p class="text-sm text-muted-foreground">
							{m.conversation_report_card_output_multiselect()}
						</p>
					{/if}
					<ul class="space-y-3">
						{#each aggregate.card.choices as choice (choice.value)}
							{@const count =
								aggregate.buckets.find((bucket) => bucket.value === choice.value)?.count ?? 0}
							{@const percentage = cohortPercentage(count, aggregate.participantCount)}
							<li>
								<div class="mb-1 flex justify-between gap-4 text-sm">
									<span>{choice.label}</span><span
										>{count} / {aggregate.participantCount} · {percentage === null
											? '—'
											: `${percentage}%`}</span
									>
								</div>
								<div aria-hidden="true" class="h-2 overflow-hidden rounded-full bg-muted">
									<div class="h-full bg-primary" style:width={`${percentage ?? 0}%`}></div>
								</div>
							</li>
						{/each}
					</ul>
					{#if aggregate.otherCount > 0}
						<p class="text-sm text-muted-foreground">
							{m.conversation_report_card_output_other({ count: aggregate.otherCount })}
						</p>
					{/if}
					{#if aggregate.card.kind === 'rating' && aggregate.rating}
						{#if aggregate.card.lowLabel}
							<p class="text-sm">{aggregate.rating.min}: {aggregate.card.lowLabel}</p>
						{/if}
						{#if aggregate.card.highLabel}
							<p class="text-sm">{aggregate.rating.max}: {aggregate.card.highLabel}</p>
						{/if}
					{/if}
					{#if aggregate.rating && aggregate.rating.mean !== null}
						<p class="text-sm">
							{m.conversation_report_card_output_mean({
								mean: aggregate.rating.mean.toFixed(2),
								count: aggregate.rating.count,
								min: aggregate.rating.min,
								max: aggregate.rating.max
							})}
						</p>
					{/if}
				</article>
			{/each}
		{/if}
		{#if output.unavailableCardIds.length || output.status === 'unavailable'}
			<p class="text-sm text-muted-foreground">
				{m.conversation_report_card_output_unavailable({ count: output.unavailableCardIds.length })}
			</p>
		{/if}
	</section>
{/if}
