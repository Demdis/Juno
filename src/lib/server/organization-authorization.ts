import * as m from '$lib/paraglide/messages';
import type { Auth } from '$lib/server/auth';
import {
	organizationRoles,
	type OrganizationAssignableRole,
	type OrganizationPermissionRequest,
	type OrganizationRole
} from '$lib/server/auth-permissions';
import { error, redirect } from '@sveltejs/kit';
import { isAPIError } from 'better-auth/api';

type CurrentUser = App.Locals['user'];
type AuthenticatedUser = NonNullable<CurrentUser>;

export const hasOrganizationPermission = async (
	auth: Auth,
	headers: Headers,
	organizationId: string,
	permissions: OrganizationPermissionRequest
) => {
	try {
		const result = await auth.api.hasPermission({
			headers,
			body: { organizationId, permissions }
		});

		return result.success;
	} catch (cause) {
		if (isAPIError(cause)) return false;
		throw cause;
	}
};

export const requireOrganizationPermission = async (
	auth: Auth,
	user: CurrentUser,
	headers: Headers,
	organizationId: string,
	permissions: OrganizationPermissionRequest,
	pathname: string
) => {
	if (!user) {
		redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`);
	}
	if (user.isAnonymous) {
		error(403, m.organization_authorization_permanent_account_required());
	}
	if (!(await hasOrganizationPermission(auth, headers, organizationId, permissions))) {
		error(403, m.organization_authorization_operation_denied());
	}

	return user;
};

export type ConversationAccessLevel = 'viewer' | 'moderator';

export type ConversationGrantProvider = {
	listConversationGrants(
		organizationId: string,
		userId: string
	): Promise<Array<{ conversationId: string; accessLevel: ConversationAccessLevel }>>;
};

/** Resolves the current member role once for the request-bound authorization context. */
export type OrganizationRoleProvider = {
	getOrganizationRole(organizationId: string, userId: string): Promise<string | null>;
};

const isOrganizationRole = (role: string): role is OrganizationRole => role in organizationRoles;

const hasRolePermission = (role: string | null, permissions: OrganizationPermissionRequest) =>
	role
		?.split(',')
		.some((value) =>
			isOrganizationRole(value) ? organizationRoles[value].authorize(permissions).success : false
		) ?? false;

export type OrganizationAuthorization = {
	readonly user: AuthenticatedUser;
	has(organizationId: string, permissions: OrganizationPermissionRequest): Promise<boolean>;
	require(organizationId: string, permissions: OrganizationPermissionRequest): Promise<void>;
	hasConversationPermission(
		organizationId: string,
		conversationId: string,
		permissions: OrganizationPermissionRequest
	): Promise<boolean>;
	requireConversationPermission(
		organizationId: string,
		conversationId: string,
		permissions: OrganizationPermissionRequest
	): Promise<void>;
	listGrantedConversationIds(organizationId: string): Promise<string[]>;
	updateMemberRole(
		organizationId: string,
		memberId: string,
		role: OrganizationAssignableRole
	): Promise<void>;
	updateOrganization(
		organizationId: string,
		data: { name: string; logo: string | null }
	): Promise<void>;
};

const conversationGrantAllows = (
	accessLevel: ConversationAccessLevel,
	permissions: OrganizationPermissionRequest
) => {
	const allowed = {
		conversation: new Set(['readAll']),
		flow: new Set(['read']),
		statement: new Set(
			accessLevel === 'moderator' ? ['read', 'moderate', 'reword', 'archive'] : ['read']
		),
		analysis: new Set(['read']),
		report: new Set(['read']),
		...(accessLevel === 'moderator' ? { participantData: new Set(['read']) } : {})
	} as const;
	const entries = Object.entries(permissions);
	return (
		entries.length > 0 &&
		entries.every(([resource, actions]) => {
			const allowedActions = allowed[resource as keyof typeof allowed];
			return Boolean(allowedActions && actions?.every((action) => allowedActions.has(action)));
		})
	);
};

export const createOrganizationAuthorization = (
	auth: Auth,
	user: CurrentUser,
	headers: Headers,
	pathname: string,
	conversationGrants?: ConversationGrantProvider,
	organizationRoleProvider?: OrganizationRoleProvider
): OrganizationAuthorization => ({
	get user() {
		if (!user) redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`);
		if (user.isAnonymous) error(403, m.organization_authorization_permanent_account_required());
		return user;
	},
	async has(organizationId, permissions) {
		if (!user || user.isAnonymous) return false;
		if (!organizationRoleProvider) {
			return hasOrganizationPermission(auth, headers, organizationId, permissions);
		}
		return hasRolePermission(
			await organizationRoleProvider.getOrganizationRole(organizationId, user.id),
			permissions
		);
	},
	async require(organizationId, permissions) {
		if (!user) redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`);
		if (user.isAnonymous) error(403, m.organization_authorization_permanent_account_required());
		if (!(await this.has(organizationId, permissions))) {
			error(403, m.organization_authorization_operation_denied());
		}
	},
	async hasConversationPermission(organizationId, conversationId, permissions) {
		if (!user || user.isAnonymous) return false;
		if (await this.has(organizationId, permissions)) return true;
		if (!conversationGrants) return false;
		return (await conversationGrants.listConversationGrants(organizationId, user.id)).some(
			(grant) =>
				grant.conversationId === conversationId &&
				conversationGrantAllows(grant.accessLevel, permissions)
		);
	},
	async requireConversationPermission(organizationId, conversationId, permissions) {
		if (!user) redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`);
		if (user.isAnonymous) error(403, m.organization_authorization_permanent_account_required());
		if (!(await this.hasConversationPermission(organizationId, conversationId, permissions))) {
			error(403, m.organization_authorization_conversation_denied());
		}
	},
	async listGrantedConversationIds(organizationId) {
		if (!user) redirect(303, `/auth/sign-in?redirectTo=${encodeURIComponent(pathname)}`);
		if (user.isAnonymous) error(403, m.organization_authorization_permanent_account_required());
		return (
			(await conversationGrants?.listConversationGrants(organizationId, user.id))?.map(
				(grant) => grant.conversationId
			) ?? []
		);
	},
	async updateMemberRole(organizationId, memberId, role) {
		await auth.api.updateMemberRole({
			headers,
			body: { organizationId, memberId, role }
		});
	},
	async updateOrganization(organizationId, data) {
		await auth.api.updateOrganization({
			headers,
			body: { organizationId, data }
		});
	}
});

/** @deprecated Require the precise permission needed by the operation instead. */
export const hasOrganizationAdminRights = (auth: Auth, headers: Headers, organizationId: string) =>
	hasOrganizationPermission(auth, headers, organizationId, { organization: ['update'] });

/** @deprecated Require the precise permission needed by the operation instead. */
export const requireOrganizationAdminRights = (
	auth: Auth,
	user: CurrentUser,
	headers: Headers,
	organizationId: string,
	pathname: string
) =>
	requireOrganizationPermission(
		auth,
		user,
		headers,
		organizationId,
		{ organization: ['update'] },
		pathname
	);
