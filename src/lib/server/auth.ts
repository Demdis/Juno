import { getRequestEvent } from '$app/server';
import * as m from '$lib/paraglide/messages';
import { createAuthEmailService, type AuthEmailEnvironment } from '$lib/server/auth-email';
import { organizationAccessControl, organizationRoles } from '$lib/server/auth-permissions';
import { organizationInvitationAccess } from '$lib/server/auth-organization-invitation-access';
import { createControlOrganizationInvitationAudit } from '$lib/server/auth-organization-invitation-audit';
import { createControlDb } from '$lib/server/db/control/client';
import { platformBootstrap, user } from '$lib/server/db/control/schema';
import { developmentAuth } from '$lib/server/development-auth';
import { developmentRoutesEnabled } from '$lib/server/development';
import { adminMcpOAuth } from '$lib/server/admin-mcp-oauth';
import { platformAccessControl, platformRoles } from '$lib/server/platform-permissions';
import { eq } from 'drizzle-orm';
import { drizzleAdapter } from 'better-auth/adapters/drizzle';
import { createAuthMiddleware } from 'better-auth/api';
import { betterAuth } from 'better-auth/minimal';
import { admin, anonymous, organization } from 'better-auth/plugins';
import { sveltekitCookies } from 'better-auth/svelte-kit';

type AuthEnvironment = Pick<App.RuntimeEnv, 'BETTER_AUTH_SECRET' | 'BETTER_AUTH_URL'> &
	AuthEmailEnvironment & {
		DEV_ROUTES_ENABLED?: string;
		PLATFORM_ADMIN_USER_IDS?: string;
	};

export const parsePlatformAdminUserIds = (value: string | undefined) =>
	value
		?.split(',')
		.map((id) => id.trim())
		.filter(Boolean) ?? [];

export const getRootAdministratorUserId = async (database: ReturnType<typeof createControlDb>) => {
	const [bootstrap] = await database
		.select({ rootUserId: platformBootstrap.rootUserId })
		.from(platformBootstrap)
		.where(eq(platformBootstrap.id, 'root-administrator'))
		.limit(1);

	return bootstrap?.rootUserId;
};

export const claimRootAdministrator = async (
	database: ReturnType<typeof createControlDb>,
	userId: string
) => {
	await database
		.insert(platformBootstrap)
		.values({ id: 'root-administrator', rootUserId: userId })
		.onConflictDoNothing();

	if ((await getRootAdministratorUserId(database)) !== userId) return false;

	await database
		.update(user)
		.set({ emailVerified: true, role: 'platformAdmin' })
		.where(eq(user.id, userId));

	return true;
};

export const createAuth = (
	database: string,
	env: AuthEnvironment,
	executionContext?: { waitUntil(promise: Promise<unknown>): void }
) => {
	const controlDatabase = createControlDb(database);
	const email = createAuthEmailService(env);
	const invitationAudit = createControlOrganizationInvitationAudit(controlDatabase);

	return betterAuth({
		baseURL: env.BETTER_AUTH_URL,
		secret: env.BETTER_AUTH_SECRET,
		// Consent is submitted only by Juno's session-bound, CSRF-protected HTML form.
		disabledPaths: ['/oauth2/consent'],
		database: drizzleAdapter(controlDatabase, { provider: 'pg' }),
		user: {
			additionalFields: {
				avatarSeed: {
					type: 'string',
					required: false,
					input: false
				}
			}
		},
		advanced: executionContext
			? { backgroundTasks: { handler: (promise) => executionContext.waitUntil(promise) } }
			: undefined,
		emailAndPassword: {
			enabled: true,
			requireEmailVerification: Boolean(email),
			revokeSessionsOnPasswordReset: true,
			...(email
				? {
						sendResetPassword: ({ user, url }: { user: { email: string }; url: string }) =>
							email.sendPasswordReset({
								to: user.email,
								url,
								copy: {
									subject: m.auth_email_reset_subject(),
									intro: m.auth_email_reset_intro(),
									action: m.auth_email_reset_action(),
									expires: m.auth_email_reset_expires(),
									ignore: m.auth_email_ignore()
								}
							})
					}
				: {})
		},
		...(email
			? {
					emailVerification: {
						autoSignInAfterVerification: true,
						sendOnSignIn: true,
						sendOnSignUp: true,
						sendVerificationEmail: ({ user, url }: { user: { email: string }; url: string }) =>
							email.sendVerification({
								to: user.email,
								url,
								copy: {
									subject: m.auth_email_verify_subject(),
									intro: m.auth_email_verify_intro(),
									action: m.auth_email_verify_action(),
									expires: m.auth_email_verify_expires(),
									ignore: m.auth_email_ignore()
								}
							})
					}
				}
			: {}),
		hooks: {
			before: organizationInvitationAccess,
			after: createAuthMiddleware(async (context) => {
				await invitationAudit.after(context);
				if (!['/sign-up/email', '/sign-in/email'].includes(context.path)) return;

				const authenticatedUser = context.context.newSession?.user;
				if (!authenticatedUser) return;

				await claimRootAdministrator(controlDatabase, authenticatedUser.id);
			})
		},
		plugins: [
			developmentAuth(controlDatabase, developmentRoutesEnabled(env)),
			adminMcpOAuth(env),
			admin({
				ac: platformAccessControl,
				roles: platformRoles,
				defaultRole: 'user',
				adminRoles: ['platformAdmin'],
				adminUserIds: parsePlatformAdminUserIds(env.PLATFORM_ADMIN_USER_IDS)
			}),
			anonymous({
				// Juno owns the durable, user-confirmed merge before removing the source identity.
				disableDeleteAnonymousUser: true
			}),
			organization({
				ac: organizationAccessControl,
				roles: organizationRoles,
				allowUserToCreateOrganization: false,
				...(email?.sendOrganizationInvitation
					? {
							sendInvitationEmail: async (invitation) => {
								await email.sendOrganizationInvitation?.({
									to: invitation.email,
									url: new URL(
										`/account/invitations/${encodeURIComponent(invitation.id)}`,
										env.BETTER_AUTH_URL
									).href,
									copy: {
										subject: m.organization_invitations_email_subject({
											organization: invitation.organization.name
										}),
										intro: m.organization_invitations_email_intro({
											organization: invitation.organization.name,
											role:
												(
													{
														participant: m.organization_invitations_role_participant,
														viewer: m.organization_invitations_role_viewer,
														moderator: m.organization_invitations_role_moderator,
														admin: m.organization_invitations_role_admin,
														owner: m.organization_invitations_role_owner
													} as Record<string, () => string>
												)[invitation.role]?.() ?? m.organization_invitations_role_unknown()
										}),
										action: m.organization_invitations_email_action(),
										expires: m.organization_invitations_email_expires(),
										ignore: m.organization_invitations_email_ignore()
									}
								});
							}
						}
					: {}),
				membershipLimit: Number.MAX_SAFE_INTEGER,
				dynamicAccessControl: { enabled: false },
				disableOrganizationDeletion: true,
				organizationHooks: invitationAudit.organizationHooks
			}),
			sveltekitCookies(getRequestEvent)
		]
	});
};

export type Auth = ReturnType<typeof createAuth>;
