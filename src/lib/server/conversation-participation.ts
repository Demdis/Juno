import { dev } from '$app/environment';
import type { ConversationLocator } from '$lib/conversation-voting/contracts';
import { canonicalizeLanguage, parseAcceptLanguage } from '$lib/language-preference';
import { controlDbFromEnv, organizationDbFromEnv } from '$lib/server/db/env';
import { createParticipantContextRepository } from '$lib/server/repositories/participant-context';
import { createParticipantAccountLinkRepository } from '$lib/server/repositories/participant-account-link';
import { createParticipantConversationRepository } from '$lib/server/repositories/participant-conversation';
import {
	createTextTranslationService,
	developmentTextTranslationProvider
} from '$lib/server/text-translation';
import { error, type Cookies } from '@sveltejs/kit';

export const participantCookie = 'juno_participant_identity';
const languageCookie = 'juno_language';
const anonymousIdentityPattern = /^[0-9a-f-]{36}$/;

export const ensureAnonymousParticipantCookie = (cookies: Cookies, rotate = false) => {
	const existing = cookies.get(participantCookie);
	if (!rotate && existing && anonymousIdentityPattern.test(existing)) return existing;
	const identity = crypto.randomUUID();
	cookies.set(participantCookie, identity, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		maxAge: 60 * 60 * 24 * 365
	});
	return identity;
};

export async function participantIdForOrganization(organizationId: string, identity: string) {
	const digest = new Uint8Array(
		await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${organizationId}:${identity}`))
	);
	const hex = Array.from(digest.slice(0, 16), (byte) => byte.toString(16).padStart(2, '0')).join(
		''
	);
	return `participant_${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

interface ParticipationRequest {
	cookies: Cookies;
	locals: App.Locals;
	platform?: App.Platform;
	request: Request;
}

export async function resolveConversationParticipation(
	event: ParticipationRequest,
	locator: ConversationLocator,
	options?: { includeVotingContent?: boolean; includeReportContent?: boolean }
) {
	if (!event.platform) error(503, 'Application platform bindings are unavailable.');

	const contextRepository = createParticipantContextRepository(
		controlDbFromEnv(event.platform.env)
	);
	const organization = await contextRepository.findOrganizationBySlug(locator.organizationSlug);
	if (!organization) error(404, 'Organization not found.');

	const repository = createParticipantConversationRepository(
		organizationDbFromEnv(event.platform.env),
		createTextTranslationService(dev ? developmentTextTranslationProvider : undefined)
	);
	const permanentUser =
		event.locals.user && !event.locals.user.isAnonymous ? event.locals.user : null;
	const anonymousIdentity = event.cookies.get(participantCookie);
	if (!anonymousIdentity || !anonymousIdentityPattern.test(anonymousIdentity)) {
		error(400, 'Participant identity is unavailable.');
	}

	if (permanentUser) {
		const accountLinkRepository = createParticipantAccountLinkRepository(
			organizationDbFromEnv(event.platform.env)
		);
		const anonymousParticipants = await accountLinkRepository.listAnonymousParticipants();
		const matchingParticipants = [];
		for (const participant of anonymousParticipants) {
			if (
				participant.id ===
				(await participantIdForOrganization(participant.organizationId, anonymousIdentity))
			) {
				matchingParticipants.push(participant);
			}
		}
		for (const participant of matchingParticipants) {
			const membership = await contextRepository.ensureParticipantMembership(
				participant.organizationId,
				permanentUser.id
			);
			await accountLinkRepository.linkAnonymousParticipant({
				organizationId: participant.organizationId,
				anonymousParticipantId: participant.id,
				memberId: membership.id,
				analysisEnvironment: event.platform.env
			});
		}
		if (matchingParticipants.length > 0) ensureAnonymousParticipantCookie(event.cookies, true);
	}

	const [conversation, existingMembership, storedLanguage, anonymousParticipant] =
		await Promise.all([
			repository.findConversation(organization.id, locator.conversationSlug, {
				includeVotingContent: options?.includeVotingContent === true,
				includeReportContent: options?.includeReportContent === true
			}),
			permanentUser
				? contextRepository.findMembership(organization.id, permanentUser.id)
				: Promise.resolve(undefined),
			permanentUser
				? contextRepository.getPreferredLanguage(permanentUser.id)
				: Promise.resolve(canonicalizeLanguage(event.cookies.get(languageCookie) ?? '')),
			permanentUser
				? Promise.resolve(undefined)
				: participantIdForOrganization(organization.id, anonymousIdentity).then((participantId) =>
						repository.ensureParticipant(organization.id, { participantId })
					)
		]);
	if (!conversation || conversation.status === 'draft' || conversation.status === 'archived') {
		error(404, 'Conversation not found.');
	}

	if (conversation.accessMode === 'private' && !existingMembership) {
		error(permanentUser ? 403 : 401, {
			message: 'This conversation is private.',
			code: 'PRIVATE_CONVERSATION'
		} as App.Error);
	}
	if (conversation.authenticationRequired && !permanentUser) {
		error(401, 'Sign in to participate in this conversation.');
	}

	let participant: { id: string; created: boolean };
	if (permanentUser) {
		const membership =
			existingMembership ??
			(await contextRepository.ensureParticipantMembership(organization.id, permanentUser.id));
		participant = await repository.ensureParticipant(organization.id, {
			memberId: membership.id
		});
	} else {
		if (!anonymousParticipant) throw new Error('Anonymous participant could not be resolved');
		participant = anonymousParticipant;
	}

	const attributionParameters = new URL(event.request.url).searchParams;
	await repository.ensureConversationAttribution(organization.id, conversation.id, participant.id, {
		sourceSlug: attributionParameters.get('source'),
		channel: attributionParameters.get('channel'),
		participantCreated: participant.created
	});

	const preferredLanguages = [
		...(storedLanguage ? [storedLanguage] : []),
		...parseAcceptLanguage(event.request.headers.get('accept-language'))
	];
	const localizedConversation = { ...conversation, preferredLanguages };

	event.locals.log.set({
		organization: { id: organization.id, slug: organization.slug },
		conversation: { id: conversation.id }
	});

	return {
		organization,
		conversation: localizedConversation,
		participantId: participant.id,
		permanentUser: Boolean(permanentUser),
		repository
	};
}

export async function setLanguagePreference(event: ParticipationRequest, language: string) {
	const canonicalLanguage = canonicalizeLanguage(language);
	if (!canonicalLanguage) error(400, 'Invalid language tag.');

	event.cookies.set(languageCookie, canonicalLanguage, {
		path: '/',
		httpOnly: true,
		sameSite: 'lax',
		secure: !dev,
		maxAge: 60 * 60 * 24 * 365
	});

	if (event.locals.user && !event.locals.user.isAnonymous) {
		if (!event.platform) error(503, 'Application platform bindings are unavailable.');
		const repository = createParticipantContextRepository(controlDbFromEnv(event.platform.env));
		await repository.setPreferredLanguage(event.locals.user.id, canonicalLanguage);
	}

	return canonicalLanguage;
}
