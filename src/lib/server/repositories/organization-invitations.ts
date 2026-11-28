import * as m from '$lib/paraglide/messages';
import type { Auth } from '$lib/server/auth';
import type { OrganizationAssignableRole } from '$lib/server/auth-permissions';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { createRequestOrganizationsContext } from './request-organizations';
import { error, redirect, type RequestEvent } from '@sveltejs/kit';
import { isAPIError } from 'better-auth/api';
import { z } from 'zod';

export const invitationRoleSchema = z.enum(['participant', 'viewer', 'moderator', 'admin']);
export const organizationInvitationPath = (id: string): `/account/invitations/${string}` =>
	`/account/invitations/${encodeURIComponent(id)}`;

export type InvitationResendOutcome = {
	outcome: 'renewed' | 'replaced';
	invitationId: string;
	invitationPath: `/account/invitations/${string}`;
};

// Keep Better Auth errors (and delivery-provider details) out of user-visible responses/logs.
const call = async <T>(operation: () => Promise<T>): Promise<T> => {
	try {
		return await operation();
	} catch (cause) {
		if (isAPIError(cause)) error(400, m.organization_invitations_error_update());
		throw cause;
	}
};

/** No control writes or conversation grants: Better Auth owns the complete consent lifecycle. */
export const createOrganizationInvitations = (
	auth: Auth,
	headers: Headers,
	authorization: OrganizationAuthorization,
	organizationId: string
) => {
	const list = async () => {
		await authorization.require(organizationId, {
			memberDirectory: ['read'],
			invitation: ['create']
		});
		return call(() => auth.api.listInvitations({ headers, query: { organizationId } }));
	};
	const find = async (id: string) => {
		// getInvitation is recipient-only; never use it to authorize an administrator.
		const invitation = (await list()).find((entry) => entry.id === id);
		if (!invitation) error(404, m.organization_invitations_error_not_found());
		return invitation;
	};
	return {
		list,
		async create(email: string, role: OrganizationAssignableRole) {
			await authorization.require(organizationId, { invitation: ['create'] });
			const parsedRole = invitationRoleSchema.safeParse(role);
			const parsedEmail = z.email().max(320).safeParse(email.trim().toLowerCase());
			if (!parsedRole.success || !parsedEmail.success)
				error(400, m.organization_invitations_error_invalid());
			return call(() =>
				auth.api.createInvitation({
					headers,
					body: { organizationId, email: parsedEmail.data, role: parsedRole.data }
				})
			);
		},
		async cancel(id: string) {
			await authorization.require(organizationId, { invitation: ['cancel'] });
			const invitation = await find(id);
			if (invitation.status !== 'pending') error(400, m.organization_invitations_error_revoke());
			return call(() =>
				auth.api.cancelInvitation({ headers, body: { invitationId: invitation.id } })
			);
		},
		async resend(id: string): Promise<InvitationResendOutcome> {
			await authorization.require(organizationId, { invitation: ['create'] });
			const invitation = await find(id);
			if (invitation.status !== 'pending') error(400, m.organization_invitations_error_resend());
			// Better Auth renews an unexpired pending invitation, but excludes expired rows from
			// its pending-email lookup. It may create a replacement or reuse another pending
			// invitation for that email. Always report the returned identity; old links are not revived.
			const role = invitationRoleSchema.safeParse(invitation.role);
			if (!role.success) error(400, m.organization_invitations_error_role());
			const result = await call(() =>
				auth.api.createInvitation({
					headers,
					body: { organizationId, email: invitation.email, role: role.data, resend: true }
				})
			);
			return {
				outcome: result.id === invitation.id ? 'renewed' : 'replaced',
				invitationId: result.id,
				invitationPath: organizationInvitationPath(result.id)
			};
		}
	};
};

export const createRequestOrganizationInvitations = async (event: RequestEvent, slug: string) => {
	const { repository, authorization } = createRequestOrganizationsContext(event);
	const organization = await repository.findOrganizationBySlug(slug);
	if (!organization) error(404, m.organization_invitations_error_organization());
	return createOrganizationInvitations(
		event.locals.auth,
		event.request.headers,
		authorization,
		organization.id
	);
};

export const createRecipientOrganizationInvitations = (
	event: Pick<RequestEvent, 'locals' | 'request' | 'url'>
) => {
	const user = event.locals.user;
	if (!user || user.isAnonymous) {
		redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(event.url.pathname)}`);
	}
	const auth = event.locals.auth;
	const headers = event.request.headers;
	const get = async (id: string) => {
		try {
			const invitation = await auth.api.getInvitation({ headers, query: { id } });
			// Defense in depth; the plugin enforces these checks again on every mutation.
			if (invitation.email.toLowerCase() !== user.email.toLowerCase())
				error(403, m.organization_invitations_error_account());
			if (invitation.status !== 'pending' || new Date(invitation.expiresAt).getTime() <= Date.now())
				error(410, m.organization_invitations_error_unavailable());
			return invitation;
		} catch (cause) {
			if (isAPIError(cause)) error(410, m.organization_invitations_error_recipient());
			throw cause;
		}
	};
	return {
		get,
		async respond(id: string, response: 'accept' | 'reject') {
			await get(id);
			if (response === 'accept')
				return call(() => auth.api.acceptInvitation({ headers, body: { invitationId: id } }));
			if (response === 'reject')
				return call(() => auth.api.rejectInvitation({ headers, body: { invitationId: id } }));
			error(400, m.organization_invitations_error_response());
		}
	};
};
