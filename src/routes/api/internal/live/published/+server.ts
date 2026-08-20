import { timingSafeEqual } from 'node:crypto';
import { json } from '@sveltejs/kit';
import { z } from 'zod';
import { conversationLiveTopics } from '$lib/server/conversation-live';
import type { RequestHandler } from './$types';

const bodySchema = z
	.object({
		organizationId: z.string().min(1).max(256),
		conversationId: z.string().min(1).max(256)
	})
	.strict();

function authorized(request: Request, secret: string | undefined): boolean {
	if (!secret) return false;
	const header = request.headers.get('authorization');
	const offered = header?.startsWith('Bearer ') ? header.slice(7) : null;
	if (!offered) return false;
	const left = Buffer.from(offered);
	const right = Buffer.from(secret);
	return left.length === right.length && timingSafeEqual(left, right);
}

export const POST: RequestHandler = async (event) => {
	if (!authorized(event.request, event.platform?.env.ANALYSIS_WORKER_SECRET)) {
		return json({ message: 'Unauthorized' }, { status: 401 });
	}

	let body: unknown;
	try {
		body = await event.request.json();
	} catch {
		return json({ message: 'Expected JSON' }, { status: 400 });
	}
	const parsed = bodySchema.safeParse(body);
	if (!parsed.success) return json({ message: 'Invalid publication payload' }, { status: 400 });

	const { publication } = conversationLiveTopics(
		parsed.data.organizationId,
		parsed.data.conversationId
	);
	event.locals.services.liveUpdates.invalidate(publication);
	event.locals.log.set({
		conversation: { id: parsed.data.conversationId, operation: 'live-published' },
		outcome: { invalidated: true }
	});
	return json({ invalidated: true });
};
