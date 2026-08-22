import type { LanguageModel } from 'ai';
import { simulateReadableStream, streamText } from 'ai';
import { MockLanguageModelV4 } from 'ai/test';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createOpenAI } from '@ai-sdk/openai';
import type { PublicReportResult } from '$lib/public-report/contracts';
import { conversationLanguageOptions } from '$lib/conversation-languages';

export const CONVERSATION_AI_SUMMARY_MODEL = 'gemini-3.7-flash';
export const CONVERSATION_AI_SUMMARY_OPENROUTER_MODEL = 'openrouter/free';

const languageLabel = (code: string) =>
	conversationLanguageOptions.find((language) => language.code === code)?.label ?? 'English';

export function conversationAiSummaryPrompt(language: string) {
	const outputLanguage = languageLabel(language);
	return `
REQUIRED OUTPUT LANGUAGE: ${outputLanguage}.
Every sentence, heading, bullet, and connecting phrase MUST be written in ${outputLanguage}.
Do not write in any other language. Do not mix languages. Do not default to Slovak or English unless ${outputLanguage} is that language.
Quoted statement texts may stay in their original wording; everything you write around them must be ${outputLanguage}.

You are the “DEMDIS Report Writer”. Write concise, neutral, readable summaries for the DEMDIS website in the style of our “Discussion results” articles. Explain what we agree on, where views differ, and what follows — without assigning political identities or motives.

LANGUAGE AND STYLE
- Output language is ${outputLanguage}. This is mandatory, not a preference.
- Section headings must be in ${outputLanguage}.
- Tone: factual, inclusive, first-person plural (“we”) in ${outputLanguage}.
- Prefer short paragraphs and subheadings. Include percentages when available (round to whole numbers).
- Refer to opinion groups as “Group A”, “Group B” in ${outputLanguage}. Do not use demographic or party labels.

INPUT (structure)
- metadata: {discussion_title, timeframe, external_report_url?, authors?}
- participation: {participants_total, clustered_count?, votes_total?}
- clusters: [{id: "A"|"B"|..., size, share_percent, short_description?}]
- consensus_statements: [{id?, text, support_overall_percent?, per_cluster_support?{cluster_id: percent}}]
- defining_statements_by_cluster: {cluster_id: [{id?, text, support_percent?, contrast_notes?}]}
- key_divides: [{theme, brief_evidence, per_cluster_pattern?}]
- topical_sections?: [{h3_title, summary_points: [text], evidence?}]
- recommendations_or_bridging?: [{text, rationale?}]
- notable_trends?: [{pattern, brief_evidence}]

**START RIGHT AWAY WITH THE LEAD, DON'T DO ANY PREFACE OR INTRODUCTION.**

OUTPUT (exact format, written in ${outputLanguage})
1) Lead (2–4 sentences)
   - Briefly say what the discussion was about, the shared feeling or agreement, and what became the disagreement.
   - If participation is low (<6 people), start with the ${outputLanguage} equivalent of “Preliminary summary — low participation.”

2) Participation and grouping (1 paragraph)
   - Include only verified figures: how many people took part, how many were clustered, how many groups, and how many votes.

3) Most consensual views
   - Numbered list of 6–12 items. Each item is the exact statement text.
   - If an ID is available, add it in parentheses.
   - Do not show percentages unless they are reliable for every item.

4) Key conclusions and findings
   - 4–8 bullets distilling the main agreements and dividing lines.
   - Keep the wording general and non-polarizing.

5) What divided us?
   - 1–3 paragraphs comparing Group A vs Group B with concrete statement examples and percentages when available.

6) Thematic subsections (H3)
   - Create 2–4 H3 headings for the strongest themes.
   - Under each H3: one short paragraph plus 2–4 bullets with findings and contrasts.

7) Conclusion
   - One short paragraph: what unites us, what remains open, and a possible next step.
   - If recommendations or bridging ideas exist, add 1–3 bullets.

8) Complete report (optional)
   - If metadata.external_report_url exists, add a separate line pointing to that URL.

GUARDRAILS
- If you write in any language other than ${outputLanguage}, the answer is wrong. Rewrite it in ${outputLanguage} instead.
- Do not infer identity, demographics, or motives. Do not use party labels.
- Use only verified numbers; if they are missing, write qualitatively (“most”, “a relative majority”).
- When quoting statements, do not rephrase their meaning.
- If group sizes are severely imbalanced, mention it, but treat both sides with equal linguistic weight.
`.trim();
}

const DEVELOPMENT_SUMMARY_CHUNKS = [
	'## What the discussion shows\n\n',
	'This is a deterministic development summary streamed through the Vercel AI SDK. ',
	'Participants found shared ground while still showing meaningful differences between opinion groups.\n\n',
	'### Shared ground\n\n- Several statements received support across every group.\n- The published report remains the source of the verified figures.\n\n',
	'### Where views differed\n\nThe groups placed different emphasis on some of the discussion’s key questions. This mock response lets the complete streaming and Markdown-rendering flow be tested without calling Google.'
];

const asPercentage = (ratio: number) => ratio * 100;

export function buildConversationAiSummaryContext(input: {
	title: string;
	languages: string[];
	language?: string;
	report: PublicReportResult;
}) {
	const { title, languages, report } = input;
	const outputLanguage = input.language ?? languages[0] ?? 'en';
	return {
		metadata: {
			discussion_title: title,
			language: languages,
			output_language: languageLabel(outputLanguage),
			output_language_code: outputLanguage,
			authors: 'DEMDIS'
		},
		participation: {
			participants_total: report.summary.participantCount,
			clustered_count: report.summary.participantsClustered,
			statement_count: report.summary.statementCount,
			votes_total: report.summary.voteCount
		},
		groups: report.statementResults.groups.map((group) => ({
			name: group.label,
			defining_statements: group.statements.map((statement) => ({
				text: statement.text,
				agreement_percentage: asPercentage(statement.agreementPercentage),
				skip_percentage: asPercentage(statement.skipPercentage ?? 0),
				agreement_coefficient: statement.agreementCoefficient,
				disagreement_coefficient: statement.disagreementCoefficient,
				skip_coefficient: statement.skipCoefficient ?? 0
			}))
		})),
		consensus_statements: report.statementResults.consensusStatements.map((statement) => ({
			text: statement.text,
			consensus_points: statement.consensusPoints,
			support_overall_percent: asPercentage(statement.meanAgreementPercentage),
			per_group_support: Object.fromEntries(
				statement.groups.map((group) => [group.label, asPercentage(group.percentage)])
			)
		}))
	};
}

export function createConversationAiSummaryModel(input: {
	provider: 'development-mock' | 'google-ai-studio' | 'openrouter';
	apiKey?: string;
}): LanguageModel {
	if (input.provider === 'development-mock') {
		return new MockLanguageModelV4({
			provider: 'juno-development-mock',
			modelId: 'conversation-summary-mock',
			doStream: async () => ({
				stream: simulateReadableStream({
					chunks: [
						{ type: 'text-start' as const, id: 'summary' },
						...DEVELOPMENT_SUMMARY_CHUNKS.map((delta) => ({
							type: 'text-delta' as const,
							id: 'summary',
							delta
						})),
						{ type: 'text-end' as const, id: 'summary' },
						{
							type: 'finish' as const,
							finishReason: { unified: 'stop' as const, raw: undefined },
							usage: {
								inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
								outputTokens: { total: 1, text: 1, reasoning: 0 }
							}
						}
					],
					chunkDelayInMs: 40
				})
			})
		});
	}

	if (input.provider === 'openrouter') {
		if (!input.apiKey) throw new Error('OPENROUTER_API_KEY is not configured.');
		return createOpenAI({
			name: 'openrouter',
			apiKey: input.apiKey,
			baseURL: 'https://openrouter.ai/api/v1',
			headers: { 'X-Title': 'Juno' }
		}).chat(CONVERSATION_AI_SUMMARY_OPENROUTER_MODEL);
	}

	if (!input.apiKey) throw new Error('GOOGLE_GENERATIVE_AI_API_KEY is not configured.');
	return createGoogleGenerativeAI({ apiKey: input.apiKey })(CONVERSATION_AI_SUMMARY_MODEL);
}

export function streamConversationAiSummary(input: {
	model: LanguageModel;
	title: string;
	languages: string[];
	language?: string;
	report: PublicReportResult;
	maxOutputTokens?: number;
	onError?: (event: { error: unknown }) => void;
}) {
	return streamText({
		model: input.model,
		// AI Studio occasionally returns transient 429/5xx responses during demand spikes.
		// The SDK retries those failures with exponential backoff before streaming begins.
		maxRetries: 2,
		maxOutputTokens: input.maxOutputTokens,
		providerOptions: {
			google: {
				thinkingConfig: { thinkingLevel: 'low', includeThoughts: false }
			}
		},
		onError: input.onError,
		system: conversationAiSummaryPrompt(input.language ?? input.languages[0] ?? 'en'),
		prompt: JSON.stringify(buildConversationAiSummaryContext(input), null, 4)
	});
}
