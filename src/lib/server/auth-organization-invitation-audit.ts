import type { createControlDb } from '$lib/server/db/control/client';
import { controlAuditEvents } from '$lib/server/db/control/schema';
import { createAuthMiddleware, getSessionFromCtx, isAPIError } from 'better-auth/api';
import type { OrganizationOptions } from 'better-auth/plugins';
import { z } from 'zod';

type AuditRow = typeof controlAuditEvents.$inferInsert;
type AuditWriter = (event: AuditRow) => Promise<void>;

const invitationResult = z.object({
	id: z.string(),
	organizationId: z.string(),
	role: z.string(),
	status: z.literal('pending')
});

/** The invitation ID is a URL capability. Only its one-way fingerprint may enter audit storage. */
export async function organizationInvitationFingerprint(id: string) {
	const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(id));
	return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Better Auth 1.6.27 invokes these hooks after its writes, outside our audit insert.
 * Await and propagate audit failures (never silently claim auditing succeeded), but do not
 * claim rollback/atomicity: the invitation or membership mutation may already be durable.
 * The plugin swallows delivery errors via runInBackgroundOrAwait; events describe successful
 * lifecycle mutations, not successful email delivery (also when delivery runs in waitUntil).
 */
export function createOrganizationInvitationAudit(write: AuditWriter) {
	// Installed dispatch preserves the returned invitation object. This request-result identity
	// distinguishes a real resend from resend:true falling through to creation, without another
	// query or retaining URL capabilities. Lifecycle integration tests pin that contract.
	const createdResults = new WeakSet<object>();
	const pendingRevocations = new WeakSet<object>();
	const record = async (
		action: 'created' | 'resent' | 'revoked' | 'accepted' | 'declined',
		invitation: { id: string; role: string },
		organizationId: string,
		actorUserId: string,
		state: string
	) => {
		await write({
			id: crypto.randomUUID(),
			organizationId,
			actorUserId,
			action: `organization.invitation.${action}`,
			targetType: 'organizationInvitation',
			targetId: await organizationInvitationFingerprint(invitation.id),
			metadata: { role: invitation.role, state }
		});
	};
	const organizationHooks = {
		afterCreateInvitation: async ({ invitation, inviter, organization }) => {
			await record('created', invitation, organization.id, inviter.id, 'pending');
			createdResults.add(invitation);
		},
		afterAcceptInvitation: async ({ invitation, user, organization }) => {
			await record('accepted', invitation, organization.id, user.id, 'accepted');
		},
		afterRejectInvitation: async ({ invitation, user, organization }) => {
			// The installed plugin allows rejecting expired invitations. Do not describe an
			// expired invitation as a successful consent operation; do not alter plugin policy.
			if (invitation.expiresAt.getTime() <= Date.now()) return;
			await record('declined', invitation, organization.id, user.id, 'rejected');
		},
		beforeCancelInvitation: async ({ invitation, organization }) => {
			// The plugin permits repeated cancellation and passes the updated row afterward.
			// The freshly loaded organization object is shared by this invocation's two hooks.
			if (invitation.status === 'pending' && invitation.expiresAt.getTime() > Date.now())
				pendingRevocations.add(organization);
		},
		afterCancelInvitation: async ({ invitation, cancelledBy, organization }) => {
			if (!pendingRevocations.delete(organization)) return;
			await record('revoked', invitation, organization.id, cancelledBy.id, 'canceled');
		}
	} satisfies NonNullable<OrganizationOptions['organizationHooks']>;

	const after = createAuthMiddleware(async (context) => {
		if (context.path !== '/organization/invite-member' || context.body?.resend !== true) return;
		const result = context.context.returned;
		if (!result || isAPIError(result) || createdResults.has(result)) return;
		const invitation = invitationResult.safeParse(result);
		if (!invitation.success) return;
		// Endpoint middleware context is not carried back into global after hooks in 1.6.27.
		const actor = (await getSessionFromCtx(context))?.user;
		if (!actor) throw new Error('Invitation audit requires an authenticated actor.');
		// The successful canonical response is authorized by the plugin; never audit body IDs.
		await record('resent', invitation.data, invitation.data.organizationId, actor.id, 'pending');
	});
	return { organizationHooks, after };
}

export function createControlOrganizationInvitationAudit(
	database: ReturnType<typeof createControlDb>
) {
	return createOrganizationInvitationAudit(async (event) => {
		await database.insert(controlAuditEvents).values(event);
	});
}
