import { and, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import { analysisResults } from '$lib/server/db/organization/analysis.schema';
import { clusterResultCardOutputs } from '$lib/server/db/organization/analysis-card-output.schema';

const id = z.string().trim().min(1).max(500);
const count = z.number().int().nonnegative();
/** Object schemas strip unknown fields at every level: never serialize stored JSON directly. */
export const analysisCardOutputSchema = z
	.object({
		schemaVersion: z.literal(1),
		card: z.object({
			id,
			number: z.number().int().positive(),
			kind: z.enum(['single-select', 'multiple-select', 'rating', 'agreement']),
			prompt: z.string().min(1).max(2_000),
			choices: z
				.array(z.object({ value: z.string().min(1).max(200), label: z.string().min(1).max(500) }))
				.min(1)
				.max(100),
			lowLabel: z.string().max(2_000).optional(),
			highLabel: z.string().max(2_000).optional()
		}),
		participantCount: count,
		submittedCount: count,
		answeredCount: count,
		otherCount: count,
		buckets: z.array(z.object({ value: z.string(), count })),
		rating: z
			.object({
				min: z.number().int().min(0).max(10),
				max: z.number().int().min(1).max(10),
				count,
				sum: z.number().int(),
				mean: z.number().finite().nullable()
			})
			.nullable()
	})
	.superRefine((output, context) => {
		const values = new Set(output.card.choices.map((choice) => choice.value));
		const total = output.buckets.reduce((sum, bucket) => sum + bucket.count, 0);
		const { kind } = output.card;
		let invalidKind = false;
		if (kind === 'single-select') {
			// Other is exclusive for single-select, but overlaps options for multiselect.
			invalidKind = total + output.otherCount !== output.answeredCount;
		} else if (kind === 'multiple-select') {
			invalidKind = total + output.otherCount < output.answeredCount;
		} else if (kind === 'agreement') {
			invalidKind =
				values.size !== 3 ||
				!['agree', 'disagree', 'skip'].every((value) => values.has(value)) ||
				output.otherCount !== 0 ||
				total !== output.answeredCount;
		} else if (output.rating) {
			const rating = output.rating;
			const weightedSum = output.buckets.reduce(
				(sum, bucket) => sum + Number(bucket.value) * bucket.count,
				0
			);
			// Canonical rating config permits integer endpoints within 0..10 / 1..10.
			// A one-point scale is valid; never invent a stricter min < max rule.
			const scale = Array.from({ length: Math.max(0, rating.max - rating.min + 1) }, (_, index) =>
				String(rating.min + index)
			);
			const expectedMean = rating.count ? rating.sum / rating.count : null;
			invalidKind =
				rating.min < 0 ||
				rating.min > 10 ||
				rating.max < 1 ||
				rating.max > 10 ||
				rating.min > rating.max ||
				values.size !== scale.length ||
				!scale.every((value) => values.has(value)) ||
				output.otherCount !== 0 ||
				total !== output.answeredCount ||
				rating.count !== output.answeredCount ||
				rating.sum !== weightedSum ||
				rating.sum < rating.min * rating.count ||
				rating.sum > rating.max * rating.count ||
				(expectedMean === null
					? rating.mean !== null
					: rating.mean === null ||
						Math.abs(rating.mean - expectedMean) > 1e-12 * Math.max(1, Math.abs(expectedMean)));
		}
		if (
			invalidKind ||
			output.answeredCount > output.submittedCount ||
			output.submittedCount > output.participantCount ||
			output.otherCount > output.answeredCount ||
			values.size !== output.card.choices.length ||
			output.buckets.length !== values.size ||
			new Set(output.buckets.map((bucket) => bucket.value)).size !== values.size ||
			output.buckets.some(
				(bucket) => !values.has(bucket.value) || bucket.count > output.answeredCount
			) ||
			(output.card.kind === 'rating') !== (output.rating !== null)
		) {
			context.addIssue({ code: 'custom', message: 'Invalid aggregate projection' });
		}
	});

export type AnalysisCardOutput = z.infer<typeof analysisCardOutputSchema>;
export type AnalysisCardOutputRead =
	| {
			status: 'available';
			resultId: string;
			outputs: AnalysisCardOutput[];
			unavailableCardIds: string[];
	  }
	| {
			status: 'unavailable';
			resultId: string;
			reason: 'result-unavailable' | 'projection-unavailable';
			unavailableCardIds: string[];
	  };

/**
 * Bind only an already-authorized result, resolved by the calling report/run boundary.
 * This is not an authorization API. It never resolves a browser-selected result and
 * cannot switch result/tenant/conversation on individual reads. Empty selection is
 * deliberately empty; no whole-conversation or live-card fallback exists.
 */
export function createAnalysisCardOutputRepository(
	database: OrganizationDb,
	scope: { organizationId: string; conversationId: string; resultId: string }
) {
	const { organizationId, conversationId, resultId } = z
		.object({ organizationId: id, conversationId: id, resultId: id })
		.parse(scope);
	return {
		async read(selectedCardIds: readonly string[]): Promise<AnalysisCardOutputRead> {
			const cardIds = [...new Set(z.array(id).max(1000).parse(selectedCardIds))];
			const [result] = await database
				.select({ id: analysisResults.id })
				.from(analysisResults)
				.where(
					and(
						eq(analysisResults.organizationId, organizationId),
						eq(analysisResults.conversationId, conversationId),
						eq(analysisResults.id, resultId),
						eq(analysisResults.status, 'ready')
					)
				)
				.limit(1);
			if (!result)
				return {
					status: 'unavailable',
					resultId,
					reason: 'result-unavailable',
					unavailableCardIds: cardIds
				};
			if (!cardIds.length)
				return { status: 'available', resultId, outputs: [], unavailableCardIds: [] };
			const rows = await database
				.select({
					flowCardId: clusterResultCardOutputs.flowCardId,
					aggregate: clusterResultCardOutputs.aggregate
				})
				.from(clusterResultCardOutputs)
				.where(
					and(
						eq(clusterResultCardOutputs.organizationId, organizationId),
						eq(clusterResultCardOutputs.conversationId, conversationId),
						eq(clusterResultCardOutputs.resultId, resultId),
						inArray(clusterResultCardOutputs.flowCardId, cardIds)
					)
				);
			const outputs: AnalysisCardOutput[] = [];
			for (const cardId of cardIds) {
				const row = rows.find((candidate) => candidate.flowCardId === cardId);
				const parsed = analysisCardOutputSchema.safeParse(row?.aggregate);
				if (parsed.success && parsed.data.card.id === cardId) outputs.push(parsed.data);
			}
			const unavailableCardIds = cardIds.filter(
				(cardId) => !outputs.some((output) => output.card.id === cardId)
			);
			return outputs.length
				? { status: 'available', resultId, outputs, unavailableCardIds }
				: { status: 'unavailable', resultId, reason: 'projection-unavailable', unavailableCardIds };
		}
	};
}
