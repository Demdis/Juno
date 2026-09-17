import { dev } from '$app/environment';
import type { CardSubmission } from '$lib/conversation-voting/contracts';
import { parseAcceptLanguage } from '$lib/language-preference';
import { conversationLiveTopics } from '$lib/server/conversation-live';
import { controlDbFromEnv, organizationDbFromEnv } from '$lib/server/db/env';
import { createParticipantContextRepository } from '$lib/server/repositories/participant-context';
import { createParticipantConversationRepository } from '$lib/server/repositories/participant-conversation';
import {
	createHmacExternalSubjectDigester,
	createParticipantConversationEmbedsRepository,
	ParticipantConversationEmbedError
} from '$lib/server/repositories/participant-conversation-embeds';
import { createStatementModerationService } from '$lib/server/statement-moderation';
import { resolveStatementModerationProvider } from '$lib/server/statement-moderation-typesafe';
import {
	createTextTranslationService,
	developmentTextTranslationProvider
} from '$lib/server/text-translation';
import { error } from '@sveltejs/kit';

interface EmbedRequest {
	locals: App.Locals;
	platform?: App.Platform;
	request: Request;
}

export type EmbedRuntimeLocator = {
	organizationSlug: string;
	conversationSlug: string;
	embedLocator: string;
	parentOrigin: string;
};

const deriveSubjectKey = async (secret: string) =>
	new Uint8Array(
		await crypto.subtle.digest(
			'SHA-256',
			new TextEncoder().encode(`juno:conversation-embed:host-subject:v1\0${secret}`)
		)
	);

async function resolveRuntime(event: EmbedRequest, locator: EmbedRuntimeLocator) {
	if (!event.platform) error(503, 'Application platform bindings are unavailable.');
	const organization = await createParticipantContextRepository(
		controlDbFromEnv(event.platform.env)
	).findOrganizationBySlug(locator.organizationSlug);
	if (!organization) error(404, 'Embed unavailable.');

	const database = organizationDbFromEnv(event.platform.env);
	const conversationRepository = createParticipantConversationRepository(
		database,
		createTextTranslationService(dev ? developmentTextTranslationProvider : undefined),
		createStatementModerationService(
			resolveStatementModerationProvider(event.platform.env, { dev })
		)
	);
	const conversation = await conversationRepository.findConversation(
		organization.id,
		locator.conversationSlug,
		{ includeVotingContent: true }
	);
	if (!conversation || conversation.status === 'draft' || conversation.status === 'archived') {
		error(404, 'Embed unavailable.');
	}
	const subjectKey = await deriveSubjectKey(event.platform.env.BETTER_AUTH_SECRET);
	const embedRepository = createParticipantConversationEmbedsRepository(
		database,
		createHmacExternalSubjectDigester(subjectKey, 1)
	);
	let placement;
	try {
		placement = await embedRepository.resolvePlacement({
			organizationId: organization.id,
			conversationId: conversation.id,
			locator: locator.embedLocator,
			origin: locator.parentOrigin
		});
	} catch (cause) {
		if (cause instanceof ParticipantConversationEmbedError) error(404, 'Embed unavailable.');
		throw cause;
	}

	event.locals.log.set({
		organization: { id: organization.id, slug: organization.slug },
		conversation: { id: conversation.id, operation: 'embed-runtime' }
	});
	return { organization, conversation, conversationRepository, embedRepository, placement };
}

async function issueCredential(
	runtime: Awaited<ReturnType<typeof resolveRuntime>>,
	locator: EmbedRuntimeLocator,
	participantId: string
) {
	return runtime.embedRepository.issueResumeCredential({
		organizationId: runtime.organization.id,
		conversationId: runtime.conversation.id,
		locator: locator.embedLocator,
		origin: locator.parentOrigin,
		participantId
	});
}

export async function initializeConversationEmbed(
	event: EmbedRequest,
	input: EmbedRuntimeLocator & {
		locale?: string;
		resumeCredential?: string;
		externalSubject?: string;
	}
) {
	const runtime = await resolveRuntime(event, input);
	let participant: { id: string; created: boolean };
	let resume: { credential: string; expiresAt: Date } | undefined;
	try {
		if (input.resumeCredential) {
			const resumed = await runtime.embedRepository.redeemResumeCredential({
				organizationId: runtime.organization.id,
				conversationId: runtime.conversation.id,
				locator: input.embedLocator,
				origin: input.parentOrigin,
				credential: input.resumeCredential
			});
			participant = { id: resumed.participantId, created: false };
			resume = resumed.renewal ?? {
				credential: input.resumeCredential,
				expiresAt: resumed.expiresAt
			};
		} else if (input.externalSubject && runtime.placement.hostIdentityEligible) {
			participant = await runtime.embedRepository.resolveHostSubject({
				organizationId: runtime.organization.id,
				conversationId: runtime.conversation.id,
				locator: input.embedLocator,
				origin: input.parentOrigin,
				externalSubject: input.externalSubject
			});
		} else {
			participant = await runtime.conversationRepository.ensureParticipant(
				runtime.organization.id,
				{ participantId: `participant_${crypto.randomUUID()}` }
			);
		}
	} catch (cause) {
		if (cause instanceof ParticipantConversationEmbedError) {
			error(cause.code === 'credential-invalid' ? 401 : 404, 'Embed unavailable.');
		}
		throw cause;
	}

	await runtime.conversationRepository.ensureConversationAttribution(
		runtime.organization.id,
		runtime.conversation.id,
		participant.id,
		{
			sourceSlug: runtime.placement.sourceSlug,
			channel: runtime.placement.channel,
			participantCreated: participant.created
		}
	);
	const preferredLanguages = [
		...(input.locale ? [input.locale] : []),
		...parseAcceptLanguage(event.request.headers.get('accept-language'))
	];
	const conversation = { ...runtime.conversation, preferredLanguages };
	const [state, activeResume] = await Promise.all([
		runtime.conversationRepository.getState(conversation, participant.id, {
			permanentUser: false
		}),
		resume ?? issueCredential(runtime, input, participant.id)
	]);
	return {
		state,
		resume: {
			credential: activeResume.credential,
			expiresAt: activeResume.expiresAt.toISOString()
		},
		conversation: {
			title: conversation.title,
			defaultLanguage: conversation.defaultLanguage,
			additionalLanguages: conversation.additionalLanguages
		}
	};
}

async function resumeConversationEmbed(
	event: EmbedRequest,
	input: EmbedRuntimeLocator & { resumeCredential: string }
) {
	const runtime = await resolveRuntime(event, input);
	let participantId: string;
	try {
		participantId = (
			await runtime.embedRepository.redeemResumeCredential({
				organizationId: runtime.organization.id,
				conversationId: runtime.conversation.id,
				locator: input.embedLocator,
				origin: input.parentOrigin,
				credential: input.resumeCredential
			})
		).participantId;
	} catch (cause) {
		if (cause instanceof ParticipantConversationEmbedError) error(401, 'Embed unavailable.');
		throw cause;
	}
	return { ...runtime, participantId };
}

export async function refreshConversationEmbed(
	event: EmbedRequest,
	input: EmbedRuntimeLocator & { resumeCredential: string }
) {
	const runtime = await resumeConversationEmbed(event, input);
	return runtime.conversationRepository.getState(runtime.conversation, runtime.participantId, {
		permanentUser: false
	});
}

export async function submitConversationEmbedCard(
	event: EmbedRequest,
	input: EmbedRuntimeLocator & { resumeCredential: string; submission: CardSubmission }
) {
	const runtime = await resumeConversationEmbed(event, input);
	const result = await runtime.conversationRepository.submit(
		runtime.conversation,
		runtime.participantId,
		input.submission,
		{ permanentUser: false }
	);
	if (input.submission.answer.kind === 'statement' && result.disposition === 'accepted') {
		event.locals.services.liveUpdates.invalidate(
			conversationLiveTopics(runtime.organization.id, runtime.conversation.id).activity
		);
	}
	return result;
}
