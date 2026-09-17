import { getRequestEvent } from '$app/server';
import {
	isStatementModerationVerdict,
	suggestedRejectionTypeForReasons,
	statementModerationReasonLabel,
	statementModerationReasons,
	statementModerationVerdicts,
	type StatementModerationReason,
	type StatementModerationVerdict
} from '$lib/statement-moderation';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import { statementModerationAssessments, statements } from '$lib/server/db/organization/schema';
import { createOrganizationEventInsert } from '$lib/server/organization-events';
import type { StatementRejectionType } from '$lib/statement-rejection';
import { and, eq } from 'drizzle-orm';

export {
	isStatementModerationVerdict,
	statementModerationReasonLabel,
	statementModerationReasons,
	statementModerationVerdicts,
	suggestedRejectionTypeForReasons
};
export type { StatementModerationReason, StatementModerationVerdict };

export interface StatementModerationInput {
	/** Submitted statement body. */
	text: string;
	/** BCP 47 language of the submitted text. */
	language: string;
	/** Conversation title for context, when available. */
	conversationTitle?: string;
}

export interface StatementModerationResult {
	verdict: StatementModerationVerdict;
	/** Expandable category list; empty for `ok`. */
	reasons: string[];
	/** 0–1 self-reported model confidence, when the provider supplies one. */
	confidence: number | null;
	/** Model or provider identifier for audit display. */
	model: string;
}

export interface StatementModerationProvider {
	assessStatement(input: StatementModerationInput): Promise<StatementModerationResult>;
}

/**
 * Stand-in provider for development and tests. Returns deterministic-ish random
 * assessments so the full pipeline (background trigger, storage, re-ordered
 * queue, suggestion UI) works before the real moderation API is plugged in.
 * Replace with an HTTP-backed provider implementing `StatementModerationProvider`.
 */
export const mockStatementModerationProvider: StatementModerationProvider = {
	async assessStatement({ text }) {
		const lowered = text.toLowerCase();
		if (/(https?:\/\/|buy now|free money|click here)/.test(lowered)) {
			return { verdict: 'flagged', reasons: ['spam'], confidence: 0.9, model: 'mock' };
		}
		if (text.trim().endsWith('?')) {
			return { verdict: 'needs-review', reasons: ['question'], confidence: 0.7, model: 'mock' };
		}
		const roll = Math.random();
		if (roll < 0.12) {
			return { verdict: 'flagged', reasons: ['vulgarity'], confidence: 0.8, model: 'mock' };
		}
		if (roll < 0.32) {
			return {
				verdict: 'needs-review',
				reasons: ['off-topic'],
				confidence: 0.6,
				model: 'mock'
			};
		}
		return { verdict: 'ok', reasons: [], confidence: 0.95, model: 'mock' };
	}
};

export const createStatementModerationService = (provider?: StatementModerationProvider) => ({
	/** Returns null when no provider is configured — moderation stays fully manual. */
	async assess(input: StatementModerationInput): Promise<StatementModerationResult | null> {
		if (!provider) return null;
		const result = await provider.assessStatement(input);
		if (!isStatementModerationVerdict(result.verdict)) {
			throw new Error('Moderation provider returned an invalid verdict');
		}
		const reasons = result.verdict === 'ok' ? [] : result.reasons.map(String);
		const confidence =
			result.confidence === null || result.confidence === undefined
				? null
				: Math.min(1, Math.max(0, result.confidence));
		return { verdict: result.verdict, reasons, confidence, model: String(result.model) };
	}
});

export type StatementModerationService = ReturnType<typeof createStatementModerationService>;

export type StatementModerationAssessmentStatus = 'complete' | 'failed';

export interface StoredStatementModerationAssessment {
	status: StatementModerationAssessmentStatus;
	/** Null on failed rows; `error` carries the cause instead. */
	verdict: StatementModerationVerdict | null;
	reasons: string[];
	confidence: number | null;
	model: string;
	error: string | null;
	assessedAt: Date;
}

/**
 * Runs one provider assessment attempt and upserts the latest assessment row
 * plus a private organization event. A failed attempt is stored as a `failed`
 * row (visible in review UI) rather than retried. No-op when no provider is
 * configured or the statement vanished meanwhile.
 */
export const assessAndStoreStatementModeration = async (
	database: OrganizationDb,
	service: StatementModerationService,
	input: {
		organizationId: string;
		conversationId: string;
		statementId: string;
		text: string;
		language: string;
		conversationTitle?: string;
	}
): Promise<void> => {
	let assessment: Awaited<ReturnType<StatementModerationService['assess']>>;
	let error: string | null = null;
	try {
		assessment = await service.assess({
			text: input.text,
			language: input.language,
			conversationTitle: input.conversationTitle
		});
	} catch (cause) {
		assessment = null;
		error = (cause instanceof Error ? cause.message : String(cause)).slice(0, 500);
	}
	if (!assessment && !error) return;

	const [statement] = await database
		.select({ id: statements.id })
		.from(statements)
		.where(
			and(
				eq(statements.organizationId, input.organizationId),
				eq(statements.conversationId, input.conversationId),
				eq(statements.id, input.statementId)
			)
		)
		.limit(1);
	if (!statement) return;

	const assessedAt = new Date();
	const row = assessment
		? {
				status: 'complete' as const,
				verdict: assessment.verdict,
				reasons: assessment.reasons,
				confidence: assessment.confidence,
				model: assessment.model,
				error: null as string | null
			}
		: {
				status: 'failed' as const,
				verdict: null as StatementModerationVerdict | null,
				reasons: [],
				confidence: null as number | null,
				model: 'unknown',
				error
			};
	await database.batch([
		database
			.insert(statementModerationAssessments)
			.values({
				id: crypto.randomUUID(),
				organizationId: input.organizationId,
				conversationId: input.conversationId,
				statementId: input.statementId,
				...row,
				assessedAt
			})
			.onConflictDoUpdate({
				target: [
					statementModerationAssessments.organizationId,
					statementModerationAssessments.conversationId,
					statementModerationAssessments.statementId
				],
				set: { ...row, assessedAt }
			}),
		assessment
			? createOrganizationEventInsert(database, {
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'system',
					actorId: null,
					eventType: 'statement.moderation.assessed',
					subjectType: 'statement',
					subjectId: input.statementId,
					data: {
						moderationAssessment: {
							verdict: assessment.verdict,
							reasons: assessment.reasons,
							confidence: assessment.confidence,
							model: assessment.model
						}
					},
					occurredAt: assessedAt
				})
			: createOrganizationEventInsert(database, {
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'system',
					actorId: null,
					eventType: 'statement.moderation.assessment-failed',
					subjectType: 'statement',
					subjectId: input.statementId,
					data: { moderationAssessment: { error } },
					occurredAt: assessedAt
				})
	]);
};

/**
 * Fire-and-forget scheduling for post-submission assessment. Uses the request
 * platform `waitUntil` when available so the response is never delayed by the
 * external API; otherwise the promise is left to settle in the background.
 * Assessment failures must never fail the submission — they are swallowed here
 * and a future assessment run overwrites the row when it succeeds.
 */
export const scheduleStatementModeration = (
	task: () => Promise<unknown>,
	onError?: (cause: unknown) => void
): void => {
	const work = task().catch((cause) => {
		try {
			onError?.(cause);
		} catch {
			// Error reporting itself must not throw out of a background task.
		}
	});
	try {
		const executionContext = getRequestEvent().platform?.ctx;
		if (executionContext) {
			executionContext.waitUntil(work);
			return;
		}
	} catch {
		// No request scope (scripts, tests): fall through to background settlement.
	}
	void work;
};
