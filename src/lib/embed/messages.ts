import { z } from 'zod';

export const EMBED_PROTOCOL = 'juno-conversation-embed/v1' as const;
export const MIN_EMBED_HEIGHT = 100;
export const MAX_EMBED_HEIGHT = 10_000;

export const embedLocatorSchema = z
	.string()
	.min(16)
	.max(128)
	.regex(/^[A-Za-z0-9_-]+$/, 'Embed locator must be URL-safe');

/** A fresh UUID must be generated for each mounted iframe instance. */
export const frameInstanceIdSchema = z.uuid();

const protocolEnvelopeShape = {
	protocol: z.literal(EMBED_PROTOCOL),
	embedLocator: embedLocatorSchema,
	frameInstanceId: frameInstanceIdSchema
};

const emptyPayloadSchema = z.strictObject({});
const localeSchema = z
	.string()
	.min(2)
	.max(35)
	.regex(/^[A-Za-z]{2,8}(?:-[A-Za-z0-9]{1,8})*$/, 'Locale must be a well-formed language tag');
const opaqueResumeCredentialSchema = z
	.string()
	.min(32)
	.max(512)
	.regex(/^[A-Za-z0-9_-]+$/, 'Resume credential must be opaque and URL-safe');
const channelSchema = z
	.string()
	.min(1)
	.max(100)
	.refine(
		(value) =>
			[...value].every((character) => {
				const codePoint = character.codePointAt(0)!;
				return codePoint >= 32 && codePoint !== 127;
			}),
		'Channel cannot contain control characters'
	);

export const readyMessageSchema = z.strictObject({
	...protocolEnvelopeShape,
	kind: z.literal('juno.embed.ready'),
	payload: emptyPayloadSchema
});

export const initializeMessageSchema = z.strictObject({
	...protocolEnvelopeShape,
	kind: z.literal('juno.embed.initialize'),
	payload: z.strictObject({
		locale: localeSchema.optional(),
		resumeCredential: opaqueResumeCredentialSchema.optional(),
		channel: channelSchema.optional()
	})
});

export const resizeMessageSchema = z.strictObject({
	...protocolEnvelopeShape,
	kind: z.literal('juno.embed.resize'),
	payload: z.strictObject({
		height: z.number().finite().min(MIN_EMBED_HEIGHT).max(MAX_EMBED_HEIGHT)
	})
});

export const completedMessageSchema = z.strictObject({
	...protocolEnvelopeShape,
	kind: z.literal('juno.embed.completed'),
	payload: emptyPayloadSchema
});

export const resumeIssuedMessageSchema = z.strictObject({
	...protocolEnvelopeShape,
	kind: z.literal('juno.embed.resume-issued'),
	payload: z.strictObject({
		credential: opaqueResumeCredentialSchema,
		expiresAt: z.iso.datetime({ offset: true })
	})
});

export const embedErrorCodeSchema = z.enum([
	'embed-disabled',
	'origin-not-allowed',
	'initialization-invalid',
	'resume-invalid',
	'access-unavailable',
	'rate-limited',
	'internal-error'
]);

export const errorMessageSchema = z.strictObject({
	...protocolEnvelopeShape,
	kind: z.literal('juno.embed.error'),
	payload: z.strictObject({
		code: embedErrorCodeSchema,
		recoverable: z.boolean()
	})
});

export const parentToFrameMessageSchema = initializeMessageSchema;
export const frameToParentMessageSchema = z.discriminatedUnion('kind', [
	readyMessageSchema,
	resizeMessageSchema,
	completedMessageSchema,
	resumeIssuedMessageSchema,
	errorMessageSchema
]);
export const embedMessageSchema = z.discriminatedUnion('kind', [
	readyMessageSchema,
	initializeMessageSchema,
	resizeMessageSchema,
	completedMessageSchema,
	resumeIssuedMessageSchema,
	errorMessageSchema
]);

export type EmbedLocator = z.infer<typeof embedLocatorSchema>;
export type FrameInstanceId = z.infer<typeof frameInstanceIdSchema>;
export type ReadyMessage = z.infer<typeof readyMessageSchema>;
export type InitializeMessage = z.infer<typeof initializeMessageSchema>;
export type ResizeMessage = z.infer<typeof resizeMessageSchema>;
export type CompletedMessage = z.infer<typeof completedMessageSchema>;
export type ResumeIssuedMessage = z.infer<typeof resumeIssuedMessageSchema>;
export type EmbedErrorCode = z.infer<typeof embedErrorCodeSchema>;
export type ErrorMessage = z.infer<typeof errorMessageSchema>;
export type ParentToFrameMessage = z.infer<typeof parentToFrameMessageSchema>;
export type FrameToParentMessage = z.infer<typeof frameToParentMessageSchema>;
export type EmbedMessage = z.infer<typeof embedMessageSchema>;

/** Safely validate untrusted postMessage data. Unknown kinds and excess fields are rejected. */
export function parseEmbedMessage(data: unknown): EmbedMessage | null {
	const result = embedMessageSchema.safeParse(data);
	return result.success ? result.data : null;
}
