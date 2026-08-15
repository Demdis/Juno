import { cardSubmissionSchema } from '$lib/conversation-voting';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import {
	castDevelopmentVote,
	developmentConversation,
	developmentParticipantCookie,
	isDevelopmentParticipantId
} from '$lib/server/development-conversation';
import { requireDevelopmentRoutes } from '$lib/server/development';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ cookies, locals, platform, request }) => {
	requireDevelopmentRoutes(platform?.env);
	if (!platform) return json({ message: 'Cloudflare bindings are unavailable.' }, { status: 503 });

	const participantId = cookies.get(developmentParticipantCookie);
	if (!isDevelopmentParticipantId(participantId)) {
		return json({ message: 'Reload the conversation before voting.' }, { status: 401 });
	}

	let input: unknown;
	try {
		input = await request.json();
	} catch {
		return json({ message: 'Expected a JSON vote submission.' }, { status: 400 });
	}

	const parsed = cardSubmissionSchema.safeParse(input);
	if (!parsed.success || parsed.data.answer.kind !== 'statement') {
		return json({ message: 'Expected a statement vote.' }, { status: 400 });
	}

	locals.log.set({
		conversation: {
			id: developmentConversation.conversationId,
			operation: 'development-vote'
		}
	});

	try {
		const disposition = await castDevelopmentVote(createOrganizationDb(platform.env.ORG_DB), {
			participantId,
			statementId: parsed.data.cardInstanceId,
			value: parsed.data.answer.value,
			submissionId: parsed.data.submissionId
		});
		locals.log.set({ outcome: { disposition } });
		return json({ disposition });
	} catch {
		locals.log.set({ outcome: { disposition: 'rejected' } });
		return json({ message: 'The development vote could not be accepted.' }, { status: 409 });
	}
};
