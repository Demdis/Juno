import * as m from '$lib/paraglide/messages';
import { isStatementRejectionType, type StatementRejectionType } from './statement-rejection';

// The same preset messages as the overview moderation controls; comments stay authored content.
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
	unclear: m.conversation_admin_moderation_reason_unclear,
	other: m.conversation_admin_moderation_other
} satisfies Record<StatementRejectionType, () => string>;
/** Translated stored rejection type; unknown legacy codes remain authored text for escaped rendering. */
export const statementRejectionLabel = (type: string) =>
	isStatementRejectionType(type) ? rejectionLabels[type]() : type;

/**
 * Client-safe AI moderation vocabulary. The server provider module re-exports
 * these so the verdict names and reason catalog stay defined exactly once.
 *
 * Verdicts: `ok` (nothing actionable), `needs-review` (human should look
 * sooner), `flagged` (likely an issue). Advisory only — the moderator decides.
 */
export const statementModerationVerdicts = ['ok', 'needs-review', 'flagged'] as const;

export type StatementModerationVerdict = (typeof statementModerationVerdicts)[number];

export const isStatementModerationVerdict = (value: string): value is StatementModerationVerdict =>
	(statementModerationVerdicts as readonly string[]).includes(value);

/** Display severity used for queue ordering: flagged first, then needs-review, then ok. */
export const statementModerationSeverity: Record<StatementModerationVerdict, number> = {
	flagged: 0,
	'needs-review': 1,
	ok: 2
};

/** Plain verdict label for detail views. */
export const moderationVerdictLabel = (verdict: StatementModerationVerdict): string =>
	verdict === 'ok'
		? m.organization_admin_moderation_ai_verdict_ok()
		: verdict === 'needs-review'
			? m.organization_admin_moderation_ai_verdict_needs_review()
			: m.organization_admin_moderation_ai_verdict_flagged();

/** Badge label with the AI marker included (no fragment concatenation in UI). */
export const moderationVerdictBadgeLabel = (
	verdict: StatementModerationVerdict,
	mode: 'advisory' | 'historical' = 'advisory'
): string => {
	if (mode === 'historical') {
		return verdict === 'ok'
			? m.organization_admin_moderation_ai_history_badge_ok()
			: verdict === 'needs-review'
				? m.organization_admin_moderation_ai_history_badge_needs_review()
				: m.organization_admin_moderation_ai_history_badge_flagged();
	}
	return verdict === 'ok'
		? m.organization_admin_moderation_ai_badge_ok()
		: verdict === 'needs-review'
			? m.organization_admin_moderation_ai_badge_needs_review()
			: m.organization_admin_moderation_ai_badge_flagged();
};

/**
 * Expandable reason catalog. Each reason optionally suggests one of the existing
 * human moderation rejection types so the UI can preselect the deny reason.
 * Storage is a plain string array, so new categories need no migration.
 */
export const statementModerationReasons = [
	{ reason: 'vulgarity', suggestedRejectionType: 'vulgar' },
	{ reason: 'hate', suggestedRejectionType: 'hate_speech' },
	{ reason: 'harassment', suggestedRejectionType: 'dignity_attack' },
	{ reason: 'off-topic', suggestedRejectionType: 'off_topic' },
	{ reason: 'question', suggestedRejectionType: 'question' },
	{ reason: 'duplicate', suggestedRejectionType: 'duplicate' },
	{ reason: 'unclear', suggestedRejectionType: 'unclear' },
	{ reason: 'spam', suggestedRejectionType: 'other' },
	{ reason: 'personal-data', suggestedRejectionType: 'other' }
] as const satisfies readonly {
	reason: string;
	suggestedRejectionType: StatementRejectionType;
}[];

export type StatementModerationReason =
	(typeof statementModerationReasons)[number]['reason'] | (string & {});

/** Translated reason label; unknown future reasons fall back to the raw value. */
export const statementModerationReasonLabel = (reason: string): string => {
	switch (reason) {
		case 'vulgarity':
			return m.organization_admin_moderation_reason_vulgarity();
		case 'hate':
			return m.organization_admin_moderation_reason_hate();
		case 'harassment':
			return m.organization_admin_moderation_reason_harassment();
		case 'off-topic':
			return m.organization_admin_moderation_reason_off_topic();
		case 'question':
			return m.organization_admin_moderation_reason_question();
		case 'duplicate':
			return m.organization_admin_moderation_reason_duplicate();
		case 'unclear':
			return m.organization_admin_moderation_reason_unclear();
		case 'spam':
			return m.organization_admin_moderation_reason_spam();
		case 'personal-data':
			return m.organization_admin_moderation_reason_personal_data();
		default:
			return reason;
	}
};

export const suggestedRejectionTypeForReasons = (
	reasons: string[]
): StatementRejectionType | null => {
	for (const reason of reasons) {
		const match = statementModerationReasons.find((entry) => entry.reason === reason);
		if (match) return match.suggestedRejectionType;
	}
	return null;
};

export type StatementModerationAssessmentStatus = 'complete' | 'failed';

export interface StatementModerationAssessmentView {
	status: StatementModerationAssessmentStatus;
	/** Null on failed rows; `error` carries the cause instead. */
	verdict: StatementModerationVerdict | null;
	reasons: string[];
	confidence: number | null;
	model: string;
	error: string | null;
	assessedAt: string;
}
