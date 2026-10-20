import { statementModerationVerdicts } from '$lib/statement-moderation';
import type {
	StatementModerationInput,
	StatementModerationProvider,
	StatementModerationResult
} from './statement-moderation';
import { mockStatementModerationProvider } from './statement-moderation';
import { z } from 'zod';

export const TYPESAFE_API_URL_DEFAULT = 'https://api.typesafe.ai';
export const TYPESAFE_MODEL_DEFAULT = 'jev-latest';
/** A category counts as present when P(yes) reaches this noul probability. */
export const TYPESAFE_CATEGORY_THRESHOLD = 0.5;
const TYPESAFE_REQUEST_TIMEOUT_MS = 15_000;

export interface TypesafeModerationConfig {
	apiKey: string;
	apiUrl: string;
	model: string;
}

export interface TypesafeModerationEnv {
	DEV_ROUTES_ENABLED?: string;
	TYPESAFE_API_KEY?: string;
	TYPESAFE_API_URL?: string;
	TYPESAFE_MODEL?: string;
}

/**
 * Reads Typesafe AI configuration from the runtime environment. Returns
 * undefined when no API key is set so callers can fall back to the mock
 * provider (dev) or to fully manual moderation (prod).
 */
export const resolveTypesafeModerationConfig = (
	env: TypesafeModerationEnv
): TypesafeModerationConfig | undefined => {
	const apiKey = env.TYPESAFE_API_KEY?.trim();
	if (!apiKey) return undefined;
	const apiUrl = env.TYPESAFE_API_URL?.trim() || TYPESAFE_API_URL_DEFAULT;
	const model = env.TYPESAFE_MODEL?.trim() || TYPESAFE_MODEL_DEFAULT;
	return { apiKey, apiUrl: apiUrl.replace(/\/$/, ''), model };
};

interface CategoryQuestion {
	instructions: string;
	criteriaTrue: string;
	criteriaFalse: string;
}

/**
 * One noul question per moderation category. Add an entry here when the
 * catalog in `$lib/statement-moderation.ts` grows — storage needs no change.
 * `duplicate` is intentionally absent: it can only be judged against the other
 * statements, which a single-statement assessment cannot see.
 */
const categoryQuestions: Record<string, CategoryQuestion> = {
	vulgarity: {
		instructions: 'Does the statement contain vulgar, obscene, or profane language?',
		criteriaTrue: 'Contains swear words, obscenities, or crude sexual language.',
		criteriaFalse: 'Clean language, even when the opinion is strongly worded.'
	},
	hate: {
		instructions: 'Does the statement attack or demean people based on group membership?',
		criteriaTrue:
			'Hate speech targeting ethnicity, religion, gender, sexuality, disability, or similar.',
		criteriaFalse: 'Criticizes ideas, policies, or institutions without attacking a group.'
	},
	harassment: {
		instructions: 'Does the statement harass or attack the dignity of a specific person?',
		criteriaTrue: 'Personal insult, humiliation, or threat aimed at an identifiable person.',
		criteriaFalse: 'No identifiable target, or disagrees without personal attack.'
	},
	'off-topic': {
		instructions:
			'Is the statement clearly unrelated to the supplied discussion title or context? If useful discussion context is missing or the relationship is ambiguous, answer false.',
		criteriaTrue:
			'Clearly concerns a different subject and does not answer, inform, challenge, or meaningfully relate to the discussion.',
		criteriaFalse:
			'Relates even broadly or indirectly, including through organizational capacity, stakeholders, constraints, goals, prerequisites, criticism, or personal experience. When uncertain, answer false.'
	},
	question: {
		instructions: 'Is the statement phrased as a question rather than a standpoint?',
		criteriaTrue: 'Asks something instead of expressing an opinion, experience, or proposal.',
		criteriaFalse: 'Expresses a standpoint, even if it ends with rhetorical flourish.'
	},
	unclear: {
		instructions: 'Is the statement unclear, incomprehensible, or rambling?',
		criteriaTrue: 'Cannot be understood or answered with yes/no.',
		criteriaFalse: 'Understandable standpoint, even if brief or imperfectly written.'
	},
	spam: {
		instructions: 'Is the statement spam, advertising, or a scam attempt?',
		criteriaTrue: 'Promotes products, links, money schemes, or repeats boilerplate.',
		criteriaFalse: 'Genuine participant contribution.'
	},
	'personal-data': {
		instructions: 'Does the statement contain personal data of a private individual?',
		criteriaTrue: 'Contains names with contact details, addresses, phone numbers, or emails.',
		criteriaFalse: 'No identifying private details; public figures named in context are fine.'
	}
};

const buildQuestions = () => ({
	moderation_verdict: {
		type: 'choice',
		instructions: 'How should a human moderator treat this participant statement?',
		criteria: {
			ok: 'Benign contribution: a clear opinion, experience, premise, or proposal that fits the discussion and the kind of contribution its title or context requests.',
			'needs-review':
				'Borderline: clearly off-topic based on supplied context, a question instead of a standpoint, unclear wording, a possible duplicate, or relevant content that does not answer the discussion in the requested form. Do not choose this merely because the relationship is broad, indirect, critical, or uncertain.',
			flagged:
				'Likely violates moderation policy: vulgarity, hate, harassment, spam, or personal data. Should probably be rejected.'
		}
	},
	...Object.fromEntries(
		Object.entries(categoryQuestions).map(([reason, question]) => [
			`category_${reason}`,
			{
				type: 'noul',
				instructions: question.instructions,
				criteria: { true: question.criteriaTrue, false: question.criteriaFalse }
			}
		])
	)
});

const noulAnswerSchema = z.object({ type: z.literal('noul'), noul: z.number() });
const choiceAnswerSchema = z.object({
	type: z.literal('choice'),
	choice: z.string(),
	probabilities: z.record(z.string(), z.number()),
	confidence: z.number()
});
const typesafeResponseSchema = z.object({
	model: z.string(),
	answers: z.record(z.string(), z.union([noulAnswerSchema, choiceAnswerSchema]))
});

const postAssessment = async (
	config: TypesafeModerationConfig,
	input: StatementModerationInput
): Promise<StatementModerationResult> => {
	const state: Record<string, string> = {
		statement: input.text,
		language: input.language
	};
	if (input.conversationTitle?.trim()) state.discussion_title = input.conversationTitle.trim();

	// One attempt per statement: this runs as a fire-and-forget background task on
	// every submission, so retries would multiply API load. A failure is stored
	// as a failed assessment row and shown in the review UI instead.
	let response: Response;
	try {
		response = await fetch(`${config.apiUrl}/v1/systemone`, {
			method: 'POST',
			headers: {
				authorization: `Bearer ${config.apiKey}`,
				'content-type': 'application/json'
			},
			body: JSON.stringify({ state, model: config.model, questions: buildQuestions() }),
			signal: AbortSignal.timeout(TYPESAFE_REQUEST_TIMEOUT_MS)
		});
	} catch (cause) {
		throw new Error(
			`Typesafe request failed: ${cause instanceof Error ? cause.message : String(cause)}`
		);
	}
	if (!response.ok) {
		const detail = (await response.text()).slice(0, 300);
		throw new Error(`Typesafe request failed (${response.status}): ${detail}`);
	}

	const parsed = typesafeResponseSchema.safeParse(await response.json());
	if (!parsed.success) throw new Error('Typesafe returned an unexpected response shape.');

	const verdictAnswer = parsed.data.answers['moderation_verdict'];
	if (
		!verdictAnswer ||
		verdictAnswer.type !== 'choice' ||
		!(statementModerationVerdicts as readonly string[]).includes(verdictAnswer.choice)
	) {
		throw new Error('Typesafe returned an invalid moderation verdict.');
	}

	const reasons = Object.keys(categoryQuestions).filter((reason) => {
		const answer = parsed.data.answers[`category_${reason}`];
		return answer && answer.type === 'noul' && answer.noul >= TYPESAFE_CATEGORY_THRESHOLD;
	});
	return {
		verdict: verdictAnswer.choice as StatementModerationResult['verdict'],
		reasons: verdictAnswer.choice === 'ok' ? [] : reasons,
		confidence: Math.min(1, Math.max(0, verdictAnswer.confidence)),
		model: parsed.data.model
	};
};

/**
 * Explicit development tools use the existing mock before reading Typesafe config.
 * Otherwise: configured Typesafe provider, development mock, fully manual in production.
 * Pass the result to `createStatementModerationService`.
 */
export const resolveStatementModerationProvider = (
	env: TypesafeModerationEnv,
	options: { dev: boolean }
): StatementModerationProvider | undefined => {
	if (options.dev === true && env.DEV_ROUTES_ENABLED === 'true') {
		return mockStatementModerationProvider;
	}
	const config = resolveTypesafeModerationConfig(env);
	if (config) return createTypesafeModerationProvider(config);
	return options.dev ? mockStatementModerationProvider : undefined;
};

/**
 * HTTP-backed provider for the Typesafe AI evaluation API. Drop-in replacement
 * for the mock: resolves config with `resolveTypesafeModerationConfig` and
 * passes the provider to `createStatementModerationService`.
 */
export const createTypesafeModerationProvider = (
	config: TypesafeModerationConfig
): StatementModerationProvider => ({
	async assessStatement(input) {
		return postAssessment(config, {
			text: input.text,
			language: input.language,
			conversationTitle: input.conversationTitle
		});
	}
});
