import { ambassadorOverviewPath, isAmbassadorInvitationToken } from '$lib/ambassador-invitation';
import * as m from '$lib/paraglide/messages';
import { withRedirectTo } from '$lib/server/auth-redirect';
import { AmbassadorRepositoryError } from '$lib/server/repositories/ambassadors';
import { createRequestAmbassadorRepository } from '$lib/server/repositories/request-organizations';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

const unavailableMessage = () => m.conversation_ambassador_invite_unavailable();

export const load: PageServerLoad = async (event) => {
	const token = event.params.token;
	const signedIn = Boolean(event.locals.user && !event.locals.user.isAnonymous);
	if (!isAmbassadorInvitationToken(token)) {
		return { inspection: { status: 'unknown' as const }, signedIn };
	}
	const ambassadors = createRequestAmbassadorRepository(event);
	const inspection = await ambassadors.inspectInvitation({
		organizationSlug: event.params.organizationSlug,
		conversationSlug: event.params.conversationSlug,
		token
	});
	return { inspection, signedIn };
};

export const actions: Actions = {
	accept: async (event) => {
		if (!event.locals.user || event.locals.user.isAnonymous) {
			redirect(
				303,
				withRedirectTo('/auth/sign-in', `${event.url.pathname}${event.url.search || ''}`)
			);
		}
		if (!isAmbassadorInvitationToken(event.params.token)) {
			return fail(404, { message: unavailableMessage() });
		}
		try {
			const ambassadors = createRequestAmbassadorRepository(event);
			await ambassadors.acceptInvitation({
				organizationSlug: event.params.organizationSlug,
				conversationSlug: event.params.conversationSlug,
				token: event.params.token
			});
		} catch (cause) {
			if (cause instanceof AmbassadorRepositoryError) {
				return fail(cause.status, { message: unavailableMessage() });
			}
			throw cause;
		}
		redirect(
			303,
			ambassadorOverviewPath(event.params.organizationSlug, event.params.conversationSlug)
		);
	},
	decline: async (event) => {
		if (!isAmbassadorInvitationToken(event.params.token)) {
			return fail(404, { message: unavailableMessage() });
		}
		try {
			const ambassadors = createRequestAmbassadorRepository(event);
			await ambassadors.declineInvitation({
				organizationSlug: event.params.organizationSlug,
				conversationSlug: event.params.conversationSlug,
				token: event.params.token
			});
		} catch (cause) {
			if (cause instanceof AmbassadorRepositoryError) {
				return fail(cause.status, { message: unavailableMessage() });
			}
			throw cause;
		}
		redirect(303, '/');
	}
};
