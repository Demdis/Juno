import { controlAuditEvents } from '$lib/server/db/control/schema';
import type { ControlDb } from '$lib/server/db/control/client';
import { APIError, createAuthEndpoint } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import { z } from 'zod';

const developmentLoginBody = z
	.object({
		email: z.email().trim().toLowerCase().optional(),
		userId: z.string().trim().min(1).optional()
	})
	.refine(({ email, userId }) => Boolean(email) !== Boolean(userId), {
		message: 'Provide exactly one of email or userId.'
	});

export const developmentAuth = (database: ControlDb, enabled: boolean) => ({
	id: 'juno-development-auth',
	endpoints: {
		developmentLogin: createAuthEndpoint(
			'/development/login',
			{
				method: 'POST',
				body: developmentLoginBody
			},
			async (context) => {
				if (!enabled) {
					throw APIError.from('NOT_FOUND', {
						code: 'DEVELOPMENT_ROUTES_DISABLED',
						message: 'Not found'
					});
				}

				const targetUser = context.body.userId
					? await context.context.internalAdapter.findUserById(context.body.userId)
					: (await context.context.internalAdapter.findUserByEmail(context.body.email!))?.user;
				if (!targetUser) {
					throw APIError.from('NOT_FOUND', {
						code: 'DEVELOPMENT_USER_NOT_FOUND',
						message: 'User not found'
					});
				}

				const session = await context.context.internalAdapter.createSession(targetUser.id, true, {
					userAgent: 'juno-development-login'
				});

				try {
					await database.insert(controlAuditEvents).values({
						id: crypto.randomUUID(),
						action: 'development.session.created',
						targetType: 'user',
						targetId: targetUser.id,
						metadata: {
							sessionId: session.id,
							selector: context.body.userId ? 'userId' : 'email'
						}
					});
				} catch (auditError) {
					await context.context.internalAdapter.deleteSession(session.token);
					throw auditError;
				}

				await setSessionCookie(context, { session, user: targetUser }, true);

				return context.json({
					user: {
						id: targetUser.id,
						email: targetUser.email,
						name: targetUser.name
					},
					session: { expiresAt: session.expiresAt }
				});
			}
		)
	}
});
