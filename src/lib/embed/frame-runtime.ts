import {
	EMBED_PROTOCOL,
	frameInstanceIdSchema,
	initializeMessageSchema,
	type EmbedLocator,
	type FrameInstanceId,
	type FrameToParentMessage,
	type InitializeMessage
} from './messages';
import { parseOriginRule } from './origin-rules';

export type EmbedFrameContext = Readonly<{
	parentOrigin: string;
	frameInstanceId: FrameInstanceId;
}>;

/** Parse non-credential frame bootstrap data from the fragment and reject non-exact origins. */
export function parseEmbedFrameFragment(hash: string): EmbedFrameContext | null {
	const parameters = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash);
	if ([...parameters.keys()].some((key) => key !== 'parentOrigin' && key !== 'frameInstanceId')) {
		return null;
	}
	if (
		parameters.getAll('parentOrigin').length !== 1 ||
		parameters.getAll('frameInstanceId').length !== 1
	) {
		return null;
	}
	try {
		const origin = parseOriginRule(parameters.get('parentOrigin') ?? '');
		const frameInstanceId = frameInstanceIdSchema.parse(parameters.get('frameInstanceId'));
		if (origin.kind !== 'exact') return null;
		return { parentOrigin: origin.value, frameInstanceId };
	} catch {
		return null;
	}
}

export function parseInitializeEvent(
	event: Pick<MessageEvent, 'source' | 'origin' | 'data'>,
	parentWindow: Window,
	context: EmbedFrameContext,
	embedLocator: EmbedLocator
): InitializeMessage | null {
	if (event.source !== parentWindow || event.origin !== context.parentOrigin) return null;
	const parsed = initializeMessageSchema.safeParse(event.data);
	if (!parsed.success) return null;
	const message = parsed.data;
	if (
		message.protocol !== EMBED_PROTOCOL ||
		message.embedLocator !== embedLocator ||
		message.frameInstanceId !== context.frameInstanceId
	)
		return null;
	return message;
}

export function frameMessage(
	context: EmbedFrameContext,
	embedLocator: EmbedLocator,
	message: Omit<FrameToParentMessage, 'protocol' | 'embedLocator' | 'frameInstanceId'>
): FrameToParentMessage {
	return {
		...message,
		protocol: EMBED_PROTOCOL,
		embedLocator,
		frameInstanceId: context.frameInstanceId
	} as FrameToParentMessage;
}
