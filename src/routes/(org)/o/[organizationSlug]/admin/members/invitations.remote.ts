import { command, getRequestEvent } from '$app/server';
import {
	createRequestOrganizationInvitations,
	invitationRoleSchema
} from '$lib/server/repositories/organization-invitations';
import { z } from 'zod';

const locator = z.object({ organizationSlug: z.string().trim().min(1).max(100) }).strict();
export const createOrganizationInvitation = command(
	locator.extend({ email: z.email().max(320), role: invitationRoleSchema }),
	async ({ organizationSlug, email, role }) => {
		const invitations = await createRequestOrganizationInvitations(
			getRequestEvent(),
			organizationSlug
		);
		await invitations.create(email, role);
		return invitations.list();
	}
);
export const cancelOrganizationInvitation = command(
	locator.extend({ invitationId: z.string().min(1).max(256) }),
	async ({ organizationSlug, invitationId }) => {
		const invitations = await createRequestOrganizationInvitations(
			getRequestEvent(),
			organizationSlug
		);
		await invitations.cancel(invitationId);
		return invitations.list();
	}
);
export const resendOrganizationInvitation = command(
	locator.extend({ invitationId: z.string().min(1).max(256) }),
	async ({ organizationSlug, invitationId }) => {
		const invitations = await createRequestOrganizationInvitations(
			getRequestEvent(),
			organizationSlug
		);
		const outcome = await invitations.resend(invitationId);
		return { ...outcome, invitations: await invitations.list() };
	}
);
