import { dev } from '$app/environment';
import { controlDbFromEnv, organizationDbFromEnv } from '$lib/server/db/env';
import { createStatementModerationService } from '$lib/server/statement-moderation';
import { resolveStatementModerationProvider } from '$lib/server/statement-moderation-typesafe';
import { createRuntimeTextTranslationService } from '$lib/server/text-translation-gemini';
import { member } from '$lib/server/db/control/schema';
import { conversationAccessGrants } from '$lib/server/db/organization/schema';
import { createOrganizationAuthorization } from '$lib/server/organization-authorization';
import { and, eq, isNull } from 'drizzle-orm';
import { error, type RequestEvent } from '@sveltejs/kit';
import { createAmbassadorRepository, createControlAmbassadorDirectory } from './ambassadors';
import { createConversationExploratoryAnalysesRepository } from './conversation-exploratory-analyses';
import { createConversationEmbedsRepository } from './conversation-embeds';
import { createConversationReportsRepository } from './conversation-reports';
import { createOrganizationSourcesRepository } from './organization-sources';
import { createOrganizationsRepository } from './organizations';

type OrganizationRequest = Pick<RequestEvent, 'locals' | 'platform' | 'request' | 'url'>;

/** Creates a request-bound authorization and repository pair. */
export const createRequestOrganizationsContext = (event: OrganizationRequest) => {
	if (!event.platform) error(503, 'Application platform bindings are unavailable.');
	const controlDatabase = controlDbFromEnv(event.platform.env);
	const organizationDatabase = organizationDbFromEnv(event.platform.env);
	const memberships = new Map<string, Promise<{ id: string; role: string } | null>>();
	const findMembership = (organizationId: string, userId: string) => {
		const key = `${organizationId}:${userId}`;
		const existing = memberships.get(key);
		if (existing) return existing;

		const lookup = controlDatabase
			.select({ id: member.id, role: member.role })
			.from(member)
			.where(and(eq(member.organizationId, organizationId), eq(member.userId, userId)))
			.limit(1)
			.then(([membership]) => membership ?? null);
		memberships.set(key, lookup);
		return lookup;
	};
	const authorization = createOrganizationAuthorization(
		event.locals.auth,
		event.locals.user,
		event.request.headers,
		event.url.pathname,
		{
			async listConversationGrants(organizationId, userId) {
				const membership = await findMembership(organizationId, userId);
				if (!membership) return [];

				return organizationDatabase
					.select({
						conversationId: conversationAccessGrants.conversationId,
						accessLevel: conversationAccessGrants.accessLevel
					})
					.from(conversationAccessGrants)
					.where(
						and(
							eq(conversationAccessGrants.organizationId, organizationId),
							eq(conversationAccessGrants.memberId, membership.id),
							isNull(conversationAccessGrants.revokedAt)
						)
					);
			}
		},
		{
			async getOrganizationRole(organizationId, userId) {
				return (await findMembership(organizationId, userId))?.role ?? null;
			}
		}
	);
	return {
		authorization,
		repository: createOrganizationsRepository(
			controlDatabase,
			organizationDatabase,
			authorization,
			createStatementModerationService(
				resolveStatementModerationProvider(event.platform.env, { dev })
			),
			createRuntimeTextTranslationService(event.platform.env, { dev })
		),
		sources: createOrganizationSourcesRepository(organizationDatabase, authorization),
		embeds: createConversationEmbedsRepository(organizationDatabase, authorization),
		reports: createConversationReportsRepository(organizationDatabase, authorization),
		exploratoryAnalyses: createConversationExploratoryAnalysesRepository(
			organizationDatabase,
			authorization
		),
		ambassadors: createAmbassadorRepository(
			organizationDatabase,
			authorization,
			createControlAmbassadorDirectory(controlDatabase, organizationDatabase)
		)
	};
};

/**
 * Creates the organization administration repository for the current request.
 * Every protected operation enforces its permission at the repository boundary.
 */
export const createRequestOrganizationsRepository = (event: OrganizationRequest) =>
	createRequestOrganizationsContext(event).repository;

export const createRequestOrganizationSourcesRepository = (event: OrganizationRequest) =>
	createRequestOrganizationsContext(event).sources;

export const createRequestConversationEmbedsRepository = (event: OrganizationRequest) =>
	createRequestOrganizationsContext(event).embeds;

export const createRequestConversationReportsRepository = (event: OrganizationRequest) =>
	createRequestOrganizationsContext(event).reports;

export const createRequestConversationExploratoryAnalysesRepository = (
	event: OrganizationRequest
) => createRequestOrganizationsContext(event).exploratoryAnalyses;

export const createRequestAmbassadorRepository = (event: OrganizationRequest) =>
	createRequestOrganizationsContext(event).ambassadors;
