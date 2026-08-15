import { dev } from '$app/environment';
import type { ConversationLocator } from '$lib/conversation-voting/contracts';
import { createControlDb } from '$lib/server/db/control/client';
import { createOrganizationDb } from '$lib/server/db/organization/client';
import { createParticipantContextRepository } from '$lib/server/repositories/participant-context';
import { createParticipantConversationRepository } from '$lib/server/repositories/participant-conversation';
import { error, type Cookies } from '@sveltejs/kit';

const participantCookie = 'juno_participant_identity';
const anonymousIdentityPattern = /^[0-9a-f-]{36}$/;

async function participantIdForOrganization(organizationId: string, identity: string) {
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
}

export async function resolveConversationParticipation(
	event: ParticipationRequest,
	locator: ConversationLocator
) {
	if (!event.platform) error(503, 'Cloudflare database bindings are unavailable.');

	const contextRepository = createParticipantContextRepository(
		createControlDb(event.platform.env.CONTROL_DB)
	);
	const organization = await contextRepository.findOrganizationBySlug(locator.organizationSlug);
	if (!organization) error(404, 'Organization not found.');

	const repository = createParticipantConversationRepository(
		createOrganizationDb(event.platform.env.ORG_DB)
	);
	const conversation = await repository.findConversation(organization.id, locator.conversationSlug);
	if (!conversation || conversation.status === 'draft' || conversation.status === 'archived') {
		error(404, 'Conversation not found.');
	}

	const permanentUser =
		event.locals.user && !event.locals.user.isAnonymous ? event.locals.user : null;
	const existingMembership = permanentUser
		? await contextRepository.findMembership(organization.id, permanentUser.id)
		: undefined;

	if (conversation.accessMode === 'private' && !existingMembership) {
		error(permanentUser ? 403 : 401, 'This conversation is private.');
	}
	if (conversation.authenticationRequired && !permanentUser) {
		error(401, 'Sign in to participate in this conversation.');
	}

	let participantId: string;
	if (permanentUser) {
		const membership =
			existingMembership ??
			(await contextRepository.ensureParticipantMembership(organization.id, permanentUser.id));
		participantId = await repository.ensureParticipant(organization.id, {
			memberId: membership.id
		});
	} else {
		const cookieValue = event.cookies.get(participantCookie);
		const identity =
			cookieValue && anonymousIdentityPattern.test(cookieValue) ? cookieValue : crypto.randomUUID();
		participantId = await repository.ensureParticipant(organization.id, {
			participantId: await participantIdForOrganization(organization.id, identity)
		});
		if (cookieValue !== identity) {
			event.cookies.set(participantCookie, identity, {
				path: '/',
				httpOnly: true,
				sameSite: 'lax',
				secure: !dev,
				maxAge: 60 * 60 * 24 * 365
			});
		}
	}

	event.locals.log.set({
		organization: { id: organization.id, slug: organization.slug },
		conversation: { id: conversation.id }
	});

	return { organization, conversation, participantId, repository };
}
