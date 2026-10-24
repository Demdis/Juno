import { timestampMsValue } from '$lib/server/db/columns';
import { controlDbFromEnv, organizationDbFromEnv } from '$lib/server/db/env';
import { member, organization, session, user } from '$lib/server/db/control/schema';
import { participants } from '$lib/server/db/organization/schema';
import { safeLocalRedirect } from '$lib/server/auth-redirect';
import { requireDevelopmentRoutes } from '$lib/server/development';
import { asc, eq, gt } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ platform, url }) => {
	requireDevelopmentRoutes(platform?.env);

	const controlDatabase = controlDbFromEnv(platform!.env);
	const organizationDatabase = organizationDbFromEnv(platform!.env);
	const [users, memberships, activeSessions, participantRows] = await Promise.all([
		controlDatabase
			.select({
				id: user.id,
				name: user.name,
				email: user.email,
				emailVerified: user.emailVerified,
				role: user.role,
				isAnonymous: user.isAnonymous,
				banned: user.banned,
				createdAt: user.createdAt
			})
			.from(user)
			.orderBy(asc(user.createdAt)),
		controlDatabase
			.select({
				id: member.id,
				userId: member.userId,
				role: member.role,
				organizationId: organization.id,
				organizationName: organization.name,
				organizationSlug: organization.slug
			})
			.from(member)
			.innerJoin(organization, eq(member.organizationId, organization.id)),
		controlDatabase
			.select({
				id: session.id,
				userId: session.userId,
				expiresAt: session.expiresAt,
				activeOrganizationId: session.activeOrganizationId,
				userAgent: session.userAgent
			})
			.from(session)
			.where(gt(session.expiresAt, timestampMsValue(new Date()))),
		organizationDatabase
			.select({
				id: participants.id,
				memberId: participants.memberId,
				organizationId: participants.organizationId,
				status: participants.status
			})
			.from(participants)
	]);

	const participantsByMember = new Map(
		participantRows
			.filter((participant) => participant.memberId)
			.map((participant) => [participant.memberId!, participant])
	);

	return {
		redirectTo: safeLocalRedirect(url.searchParams.get('redirectTo'), '/account'),
		users: users.map((currentUser) => ({
			...currentUser,
			memberships: memberships
				.filter((membership) => membership.userId === currentUser.id)
				.map((membership) => ({
					...membership,
					participant: participantsByMember.get(membership.id) ?? null
				})),
			sessions: activeSessions
				.filter((activeSession) => activeSession.userId === currentUser.id)
				.map((activeSession) => ({
					id: activeSession.id,
					expiresAt: activeSession.expiresAt,
					activeOrganizationId: activeSession.activeOrganizationId,
					developmentLogin: activeSession.userAgent === 'juno-development-login'
				}))
		}))
	};
};

export const actions: Actions = {
	login: async ({ locals, platform, request }) => {
		requireDevelopmentRoutes(platform?.env);

		const formData = await request.formData();
		const userId = String(formData.get('userId') ?? '').trim();
		if (!userId) return fail(400, { message: 'Choose a user.' });

		try {
			await locals.auth.api.developmentLogin({ body: { userId } });
		} catch {
			return fail(400, { message: 'Unable to create the development session.' });
		}

		redirect(303, safeLocalRedirect(String(formData.get('redirectTo') ?? ''), '/account'));
	}
};
