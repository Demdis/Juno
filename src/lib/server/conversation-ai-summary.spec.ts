import { describe, expect, it } from 'vitest';
import { publicReportFixture } from '$lib/dev/component-playground/fixtures/public-report';
import {
	buildConversationAiSummaryContext,
	CONVERSATION_AI_SUMMARY_MODEL,
	CONVERSATION_AI_SUMMARY_OPENROUTER_MODEL,
	conversationAiSummaryPrompt,
	createConversationAiSummaryModel,
	streamConversationAiSummary
} from './conversation-ai-summary';

describe('conversation AI summary', () => {
	it('shapes the published report like the Themis summary context', () => {
		const context = buildConversationAiSummaryContext({
			title: 'Public life',
			languages: ['en', 'sk'],
			report: publicReportFixture
		});

		expect(context.metadata).toEqual({
			discussion_title: 'Public life',
			language: ['en', 'sk'],
			output_language: 'English',
			output_language_code: 'en',
			authors: 'DEMDIS'
		});
		expect(context.participation).toEqual({
			participants_total: 36,
			clustered_count: 36,
			statement_count: 53,
			votes_total: 1392
		});
		expect(context.groups[0]).toMatchObject({
			name: 'Group A',
			defining_statements: expect.any(Array)
		});
		expect(context.consensus_statements[0]).toMatchObject({
			text: expect.any(String),
			consensus_points: 24,
			support_overall_percent: 91,
			per_group_support: { 'Group A': 90, 'Group B': 86 }
		});
	});

	it('asks the model to write in the selected UI language', () => {
		expect(conversationAiSummaryPrompt('cs')).toContain('REQUIRED OUTPUT LANGUAGE: Čeština.');
		expect(conversationAiSummaryPrompt('cs')).toContain(
			'Do not default to Slovak or English unless Čeština is that language.'
		);
		expect(conversationAiSummaryPrompt('en')).toContain('REQUIRED OUTPUT LANGUAGE: English.');
	});

	it('streams the deterministic SDK mock in development', async () => {
		const result = streamConversationAiSummary({
			model: createConversationAiSummaryModel({ provider: 'development-mock' }),
			title: 'Public life',
			languages: ['en'],
			report: publicReportFixture
		});

		const text = await result.text;
		expect(text).toContain('## What the discussion shows');
		expect(text).toContain('Vercel AI SDK');
		expect(text).toContain('### Where views differed');
	});

	it('configures the requested Google AI Studio model', () => {
		const model = createConversationAiSummaryModel({
			provider: 'google-ai-studio',
			apiKey: 'test-key'
		});

		expect(model).not.toBeTypeOf('string');
		if (typeof model === 'string') throw new Error('Expected a configured model instance.');
		expect(model.provider).toBe('google.generative-ai');
		expect(model.modelId).toBe(CONVERSATION_AI_SUMMARY_MODEL);
	});

	it('configures the OpenRouter free router locally', () => {
		const model = createConversationAiSummaryModel({
			provider: 'openrouter',
			apiKey: 'test-key'
		});

		expect(model).not.toBeTypeOf('string');
		if (typeof model === 'string') throw new Error('Expected a configured model instance.');
		expect(model.provider).toBe('openrouter.chat');
		expect(model.modelId).toBe(CONVERSATION_AI_SUMMARY_OPENROUTER_MODEL);
		expect(model.modelId).toBe('openrouter/free');
	});

	it('requires the selected provider key', () => {
		expect(() => createConversationAiSummaryModel({ provider: 'google-ai-studio' })).toThrow(
			'GOOGLE_GENERATIVE_AI_API_KEY is not configured.'
		);
		expect(() => createConversationAiSummaryModel({ provider: 'openrouter' })).toThrow(
			'OPENROUTER_API_KEY is not configured.'
		);
	});
});
