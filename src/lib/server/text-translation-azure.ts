import { useLogger } from 'evlog/sveltekit';
import { z } from 'zod';
import {
	createTextTranslationService,
	developmentTextTranslationProvider,
	type TextTranslationProvider
} from './text-translation';

export const AZURE_TRANSLATOR_ENDPOINT_DEFAULT = 'https://api.cognitive.microsofttranslator.com';
const AZURE_TRANSLATOR_TIMEOUT_MS = 10_000;

export interface AzureTranslatorConfig {
	key: string;
	region: string;
	endpoint: string;
}

export interface AzureTranslatorEnv {
	DEV_ROUTES_ENABLED?: string;
	AZURE_TRANSLATOR_KEY?: string;
	AZURE_TRANSLATOR_REGION?: string;
	AZURE_TRANSLATOR_ENDPOINT?: string;
}

/**
 * Reads Azure AI Translator configuration from the runtime environment. Returns undefined unless
 * both the key and the resource region are set.
 */
export const resolveAzureTranslatorConfig = (
	env: AzureTranslatorEnv
): AzureTranslatorConfig | undefined => {
	const key = env.AZURE_TRANSLATOR_KEY?.trim();
	const region = env.AZURE_TRANSLATOR_REGION?.trim();
	if (!key || !region) return undefined;
	const endpoint = env.AZURE_TRANSLATOR_ENDPOINT?.trim() || AZURE_TRANSLATOR_ENDPOINT_DEFAULT;
	return { key, region, endpoint: endpoint.replace(/\/$/, '') };
};

const detectResponseSchema = z.array(z.object({ language: z.string() })).length(1);
const translateResponseSchema = z
	.array(
		z.object({
			translations: z.array(z.object({ to: z.string(), text: z.string() }))
		})
	)
	.length(1);

const postTranslator = async (
	config: AzureTranslatorConfig,
	path: string,
	params: URLSearchParams,
	text: string
): Promise<unknown> => {
	params.set('api-version', '3.0');
	const response = await fetch(`${config.endpoint}/${path}?${params}`, {
		method: 'POST',
		headers: {
			'Ocp-Apim-Subscription-Key': config.key,
			'Ocp-Apim-Subscription-Region': config.region,
			'Content-Type': 'application/json',
			'X-ClientTraceId': crypto.randomUUID()
		},
		body: JSON.stringify([{ text }]),
		signal: AbortSignal.timeout(AZURE_TRANSLATOR_TIMEOUT_MS)
	});
	if (!response.ok) {
		// The error body names the Azure error code only; it never echoes the submitted text.
		const detail = (await response.text().catch(() => '')).slice(0, 300);
		throw new Error(`Azure Translator ${path} failed (${response.status}): ${detail}`);
	}
	return response.json();
};

/** HTTP provider for Azure AI Translator (Text Translation v3). */
export const createAzureTextTranslationProvider = (
	config: AzureTranslatorConfig
): TextTranslationProvider => ({
	async detectLanguage({ text }) {
		const [result] = detectResponseSchema.parse(
			await postTranslator(config, 'detect', new URLSearchParams(), text)
		);
		return result.language;
	},

	async translateText({ text, sourceLanguage, targetLanguages }) {
		const params = new URLSearchParams({ from: sourceLanguage });
		for (const language of targetLanguages) params.append('to', language);
		const [result] = translateResponseSchema.parse(
			await postTranslator(config, 'translate', params, text)
		);
		// Azure echoes the requested codes; map them back to the conversation's spelling.
		const requested = new Map(
			targetLanguages.map((language) => [language.toLowerCase(), language])
		);
		return result.translations.map((translation) => ({
			language: requested.get(translation.to.toLowerCase()) ?? translation.to,
			text: translation.text
		}));
	}
});

/**
 * Explicit development tools keep the deterministic provider. Otherwise: Azure Translator when
 * configured, the development provider locally, and no machine translation in production.
 * Pass the result to `createTextTranslationService`.
 */
export const resolveTextTranslationProvider = (
	env: AzureTranslatorEnv,
	options: { dev: boolean }
): TextTranslationProvider | undefined => {
	if (options.dev === true && env.DEV_ROUTES_ENABLED === 'true') {
		return developmentTextTranslationProvider;
	}
	const config = resolveAzureTranslatorConfig(env);
	if (config) return createAzureTextTranslationProvider(config);
	return options.dev ? developmentTextTranslationProvider : undefined;
};

const logTranslationFailure = (cause: unknown) => {
	try {
		// Record only the failure; participant text never enters the log.
		useLogger().set({
			translation: {
				outcome: 'failed',
				error: cause instanceof Error ? cause.message : String(cause)
			}
		});
	} catch {
		// Scripts and repository tests have no request-scoped evlog context.
	}
};

/** Translation service for a request: the resolved provider plus best-effort failure logging. */
export const createRuntimeTextTranslationService = (
	env: AzureTranslatorEnv,
	options: { dev: boolean }
) =>
	createTextTranslationService(resolveTextTranslationProvider(env, options), {
		onError: logTranslationFailure
	});
