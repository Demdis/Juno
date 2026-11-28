import { APIError, createAuthMiddleware, getAuthoritativeSessionFromCtx } from 'better-auth/api';
import { getOrgAdapter, hasPermission } from 'better-auth/plugins/organization';
import { organizationAccessControl, organizationRoles } from './auth-permissions';

/** Protect every plugin read that includes the organization-wide invitation directory.
 * Keep recipient invitation lookup and own-session organization discovery separate.
 */
export const organizationInvitationAccess = createAuthMiddleware(async (context) => {
	const fullOrganization = context.path === '/organization/get-full-organization';
	if (!fullOrganization && context.path !== '/organization/list-invitations') return;

	const session = await getAuthoritativeSessionFromCtx(context);
	if (!session) throw APIError.fromStatus('UNAUTHORIZED');
	if (session.user.isAnonymous) throw APIError.fromStatus('FORBIDDEN');

	const options = {
		ac: organizationAccessControl,
		roles: organizationRoles,
		dynamicAccessControl: { enabled: false }
	};
	const adapter = getOrgAdapter(context.context, options);
	// Match the installed plugin: slug wins over ID only for get-full-organization;
	// an explicit ID wins over the active-organization preference for both reads.
	const slug = fullOrganization && context.query?.organizationSlug;
	const organizationId = slug
		? (await adapter.findOrganizationBySlug(slug))?.id
		: context.query?.organizationId || session.session.activeOrganizationId;
	if (!organizationId) {
		// Preserve the plugin's harmless null discovery response with no active org.
		if (fullOrganization && !slug) return;
		throw APIError.fromStatus('BAD_REQUEST');
	}
	const member = await adapter.findMemberByOrgId({
		userId: session.user.id,
		organizationId
	});
	if (
		!member ||
		!(await hasPermission(
			{
				organizationId,
				role: member.role,
				options,
				permissions: { memberDirectory: ['read'], invitation: ['create'] }
			},
			context
		))
	) {
		throw APIError.fromStatus('FORBIDDEN');
	}
});
