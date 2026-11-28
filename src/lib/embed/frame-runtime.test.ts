import { describe, expect, it } from 'vitest';
import { EMBED_PROTOCOL } from './messages';
import { parseEmbedFrameFragment, parseInitializeEvent } from './frame-runtime';

const instance = '019c80cc-c538-7ac0-bf67-03a216d8c35b';
const locator = 'embed_locator_1234567890';

describe('embed frame runtime messaging', () => {
	it('accepts only one exact parent origin and frame instance in the fragment', () => {
		expect(
			parseEmbedFrameFragment(
				`#parentOrigin=https%3A%2F%2Fhost.example&frameInstanceId=${instance}`
			)
		).toEqual({ parentOrigin: 'https://host.example', frameInstanceId: instance });
		for (const fragment of [
			`#parentOrigin=https%3A%2F%2Fhost.example%2Fpath&frameInstanceId=${instance}`,
			`#parentOrigin=https%3A%2F%2F*.example&frameInstanceId=${instance}`,
			`#parentOrigin=https%3A%2F%2Fhost.example&frameInstanceId=${instance}&credential=secret`,
			`#parentOrigin=https%3A%2F%2Fhost.example&parentOrigin=https%3A%2F%2Fevil.example&frameInstanceId=${instance}`,
			'#parentOrigin=https%3A%2F%2Fhost.example&frameInstanceId=shared'
		])
			expect(parseEmbedFrameFragment(fragment)).toBeNull();
	});

	it('accepts initialize only from the exact parent window, origin, protocol, locator and instance', () => {
		const parent = {} as Window;
		const context = { parentOrigin: 'https://host.example', frameInstanceId: instance } as const;
		const message = {
			protocol: EMBED_PROTOCOL,
			embedLocator: locator,
			frameInstanceId: instance,
			kind: 'juno.embed.initialize',
			payload: {}
		};
		expect(
			parseInitializeEvent(
				{ source: parent, origin: context.parentOrigin, data: message },
				parent,
				context,
				locator
			)
		).toEqual(message);
		for (const event of [
			{ source: {} as Window, origin: context.parentOrigin, data: message },
			{ source: parent, origin: 'https://evil.example', data: message },
			{
				source: parent,
				origin: context.parentOrigin,
				data: { ...message, embedLocator: 'another_locator_123456' }
			},
			{
				source: parent,
				origin: context.parentOrigin,
				data: { ...message, payload: { participantId: 'p1' } }
			}
		])
			expect(parseInitializeEvent(event, parent, context, locator)).toBeNull();
	});
});
