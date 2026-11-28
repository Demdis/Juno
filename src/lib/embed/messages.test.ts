import { describe, expect, it } from 'vitest';
import {
	EMBED_PROTOCOL,
	MAX_EMBED_HEIGHT,
	MIN_EMBED_HEIGHT,
	embedMessageSchema,
	frameToParentMessageSchema,
	initializeMessageSchema,
	parentToFrameMessageSchema,
	parseEmbedMessage,
	resizeMessageSchema
} from './messages';

const envelope = {
	protocol: EMBED_PROTOCOL,
	embedLocator: 'embed_locator_1234567890',
	frameInstanceId: '019c80cc-c538-7ac0-bf67-03a216d8c35b'
};

describe('embed message protocol', () => {
	it.each([
		{ ...envelope, kind: 'juno.embed.ready', payload: {} },
		{
			...envelope,
			kind: 'juno.embed.initialize',
			payload: {
				locale: 'pt-BR',
				resumeCredential: 'opaque_resume_credential_12345678901234567890',
				externalSubject: 'publisher-user:42'
			}
		},
		{ ...envelope, kind: 'juno.embed.resize', payload: { height: 640.5 } },
		{ ...envelope, kind: 'juno.embed.completed', payload: {} },
		{
			...envelope,
			kind: 'juno.embed.resume-issued',
			payload: {
				credential: 'next_opaque_resume_credential_123456789012345',
				expiresAt: '2027-09-01T12:00:00Z'
			}
		},
		{
			...envelope,
			kind: 'juno.embed.error',
			payload: { code: 'access-unavailable', recoverable: false }
		}
	])('accepts the $kind shape', (message) => {
		expect(embedMessageSchema.safeParse(message).success).toBe(true);
		expect(parseEmbedMessage(message)).toEqual(message);
	});

	it('separates messages by direction', () => {
		const initialize = { ...envelope, kind: 'juno.embed.initialize', payload: {} };
		const resize = { ...envelope, kind: 'juno.embed.resize', payload: { height: 500 } };
		expect(parentToFrameMessageSchema.safeParse(initialize).success).toBe(true);
		expect(parentToFrameMessageSchema.safeParse(resize).success).toBe(false);
		expect(frameToParentMessageSchema.safeParse(resize).success).toBe(true);
		expect(frameToParentMessageSchema.safeParse(initialize).success).toBe(false);
	});

	it('requires the exact version, locator, and frame instance on every message', () => {
		const valid = { ...envelope, kind: 'juno.embed.ready', payload: {} };
		for (const message of [
			{ ...valid, protocol: 'juno-conversation-embed/v2' },
			{ ...valid, protocol: undefined },
			{ ...valid, embedLocator: 'short' },
			{ ...valid, embedLocator: 'not/url/safe/locator' },
			{ ...valid, frameInstanceId: 'shared-frame' },
			{ kind: valid.kind, payload: valid.payload }
		]) {
			expect(embedMessageSchema.safeParse(message).success).toBe(false);
			expect(parseEmbedMessage(message)).toBeNull();
		}
	});

	it('rejects unknown kinds and excess envelope or payload fields', () => {
		for (const message of [
			{ ...envelope, kind: 'juno.embed.navigate', payload: {} },
			{ ...envelope, kind: 'juno.embed.ready', payload: {}, participantId: 'p-1' },
			{ ...envelope, kind: 'juno.embed.ready', payload: { progress: 50 } },
			{
				...envelope,
				kind: 'juno.embed.initialize',
				payload: { participantId: 'p-1' }
			},
			{
				...envelope,
				kind: 'juno.embed.completed',
				payload: { answers: ['secret'] }
			},
			{
				...envelope,
				kind: 'juno.embed.error',
				payload: { code: 'internal-error', recoverable: true, message: 'database detail' }
			}
		]) {
			expect(embedMessageSchema.safeParse(message).success).toBe(false);
		}
	});
});

describe('initialize payload safety', () => {
	it('allows an empty initialization and only documented bounded values', () => {
		expect(
			initializeMessageSchema.safeParse({ ...envelope, kind: 'juno.embed.initialize', payload: {} })
				.success
		).toBe(true);
		for (const payload of [
			{ locale: 'x' },
			{ locale: 'en_US' },
			{ resumeCredential: 'too-short' },
			{ resumeCredential: `${'x'.repeat(32)}=` },
			{ externalSubject: '' },
			{ externalSubject: 'x'.repeat(257) },
			{ externalSubject: 'person@example.org' },
			{ externalSubject: 'display name' },
			{ sourceId: 'source-1' },
			{ cardId: 'card-1' },
			{ nextState: {} }
		]) {
			expect(
				initializeMessageSchema.safeParse({
					...envelope,
					kind: 'juno.embed.initialize',
					payload
				}).success,
				JSON.stringify(payload)
			).toBe(false);
		}
	});
});

describe('resize bounds', () => {
	it.each([MIN_EMBED_HEIGHT, 640.25, MAX_EMBED_HEIGHT])('accepts finite height %s', (height) => {
		expect(
			resizeMessageSchema.safeParse({
				...envelope,
				kind: 'juno.embed.resize',
				payload: { height }
			}).success
		).toBe(true);
	});

	it.each([
		MIN_EMBED_HEIGHT - 0.01,
		MAX_EMBED_HEIGHT + 0.01,
		-1,
		Number.NaN,
		Number.POSITIVE_INFINITY,
		Number.NEGATIVE_INFINITY,
		'640'
	])('rejects unsafe height %s', (height) => {
		expect(
			resizeMessageSchema.safeParse({
				...envelope,
				kind: 'juno.embed.resize',
				payload: { height }
			}).success
		).toBe(false);
	});
});
