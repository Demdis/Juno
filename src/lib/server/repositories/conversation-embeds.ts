import {
	normalizeOriginPolicy,
	parseOriginRule,
	type OriginPolicyInput
} from '$lib/embed/origin-rules';
import { hasPlacementDomains, normalizePlacementOrigins } from '$lib/embed/placement-origins';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationEmbedHostOrigins,
	conversationEmbedHosts,
	conversationEmbedPlacements,
	conversationEmbedPolicies,
	conversations,
	organizationEvents,
	organizationSources
} from '$lib/server/db/organization/schema';
import { createOrganizationEventRecord } from '$lib/server/organization-events';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { and, asc, eq } from 'drizzle-orm';

export type ConversationEmbedErrorCode =
	| 'legacy-placement'
	| 'invalid-host'
	| 'invalid-name'
	| 'invalid-channel'
	| 'invalid-origin-policy'
	| 'host-not-found'
	| 'source-not-found'
	| 'conversation-not-found'
	| 'placement-not-found'
	| 'policy-not-found'
	| 'not-public'
	| 'authentication-required'
	| 'stale'
	| 'conflict';

export class ConversationEmbedError extends Error {
	constructor(
		readonly status: 400 | 404 | 409,
		readonly code: ConversationEmbedErrorCode
	) {
		super(code);
	}
}

const uniqueViolation = (cause: unknown): boolean =>
	Boolean(
		cause &&
		typeof cause === 'object' &&
		(('code' in cause && cause.code === '23505') ||
			('cause' in cause && uniqueViolation(cause.cause)))
	);

const normalizeName = (value: string) => {
	const result = value.trim();
	if (!result || result.length > 200) throw new ConversationEmbedError(400, 'invalid-name');
	return result;
};

const normalizeDescription = (value: string) => {
	const result = value.trim();
	if (result.length > 200) throw new ConversationEmbedError(400, 'invalid-name');
	return result;
};

const normalizeChannel = (value: string | null | undefined) => {
	const result = value?.trim() || null;
	if (result && result.length > 200) throw new ConversationEmbedError(400, 'invalid-channel');
	return result;
};

const nextUpdatedAt = (previous: Date | undefined) =>
	new Date(Math.max(Date.now(), (previous?.getTime() ?? -1) + 1));

const normalizeRules = (input: OriginPolicyInput) => {
	try {
		const policy = normalizeOriginPolicy(input);
		return { mode: policy.mode, rules: policy.rules.map(({ value }) => value) };
	} catch {
		throw new ConversationEmbedError(400, 'invalid-origin-policy');
	}
};

const placementOrigins = (input: readonly string[] | null | undefined) => {
	try {
		return normalizePlacementOrigins(input);
	} catch {
		throw new ConversationEmbedError(400, 'invalid-origin-policy');
	}
};

const requireEditablePlacement = (placement: {
	sourceId: string | null;
	originRules: string[] | null;
}) => {
	if (!placement.sourceId || !hasPlacementDomains(placement.originRules))
		throw new ConversationEmbedError(400, 'legacy-placement');
};

const normalizeExactOrigins = (origins: readonly string[]) => {
	try {
		return [
			...new Set(
				origins.map((origin) => {
					const rule = parseOriginRule(origin);
					if (rule.kind !== 'exact') throw new TypeError('Hosts require exact origins');
					return rule.value;
				})
			)
		].sort();
	} catch {
		throw new ConversationEmbedError(400, 'invalid-origin-policy');
	}
};

const randomOpaque = () => {
	const bytes = crypto.getRandomValues(new Uint8Array(32));
	return btoa(String.fromCharCode(...bytes))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replace(/=+$/, '');
};

const loadPolicy = async (database: OrganizationDb, organizationId: string) => {
	const [policy] = await database
		.select()
		.from(conversationEmbedPolicies)
		.where(eq(conversationEmbedPolicies.organizationId, organizationId))
		.limit(1);
	return policy;
};

const loadHost = async (database: OrganizationDb, organizationId: string, hostId: string) => {
	const [host] = await database
		.select()
		.from(conversationEmbedHosts)
		.where(
			and(
				eq(conversationEmbedHosts.organizationId, organizationId),
				eq(conversationEmbedHosts.id, hostId)
			)
		)
		.limit(1);
	if (!host) return undefined;
	const originRows = await database
		.select({ origin: conversationEmbedHostOrigins.origin })
		.from(conversationEmbedHostOrigins)
		.where(
			and(
				eq(conversationEmbedHostOrigins.organizationId, organizationId),
				eq(conversationEmbedHostOrigins.hostId, hostId)
			)
		)
		.orderBy(asc(conversationEmbedHostOrigins.origin));
	return { ...host, exactOrigins: originRows.map(({ origin }) => origin) };
};

const loadPlacement = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string,
	placementId: string
) => {
	const [placement] = await database
		.select()
		.from(conversationEmbedPlacements)
		.where(
			and(
				eq(conversationEmbedPlacements.organizationId, organizationId),
				eq(conversationEmbedPlacements.conversationId, conversationId),
				eq(conversationEmbedPlacements.id, placementId)
			)
		)
		.limit(1);
	return placement;
};

const policySnapshot = (policy: {
	mode: 'disabled' | 'allowlist' | 'anywhere';
	originRules: string[];
}) => ({
	mode: policy.mode,
	originRules: { rules: policy.originRules }
});
const hostSnapshot = (host: {
	name: string;
	status: 'active' | 'disabled';
	identityMode: 'juno_anonymous' | 'host_provided';
	exactOrigins: string[];
}) => ({
	name: host.name,
	status: host.status,
	identityMode: host.identityMode,
	exactOrigins: host.exactOrigins
});
const placementSnapshot = (placement: {
	name: string;
	hostId: string | null;
	status: 'active' | 'disabled';
	originRules: string[] | null;
	sourceId: string | null;
	channel: string | null;
	securityGeneration: number;
}) => ({
	name: placement.name,
	hostId: placement.hostId,
	status: placement.status,
	originRules: placement.originRules ? { rules: placement.originRules } : null,
	sourceId: placement.sourceId,
	channel: placement.channel,
	securityGeneration: placement.securityGeneration
});

const requireConversation = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string,
	active: boolean
) => {
	const [conversation] = await database
		.select({
			id: conversations.id,
			accessMode: conversations.accessMode,
			authenticationRequired: conversations.authenticationRequired
		})
		.from(conversations)
		.where(
			and(eq(conversations.organizationId, organizationId), eq(conversations.id, conversationId))
		)
		.limit(1);
	if (!conversation) throw new ConversationEmbedError(404, 'conversation-not-found');
	if (active && conversation.accessMode === 'private')
		throw new ConversationEmbedError(400, 'not-public');
	if (active && conversation.authenticationRequired)
		throw new ConversationEmbedError(400, 'authentication-required');
};

const validateReferences = async (
	database: OrganizationDb,
	input: {
		organizationId: string;
		conversationId: string;
		hostId?: string | null;
		sourceId?: string | null;
		active: boolean;
		requireSource?: boolean;
	}
) => {
	await requireConversation(database, input.organizationId, input.conversationId, input.active);
	if (input.hostId) {
		const host = await loadHost(database, input.organizationId, input.hostId);
		if (!host || (input.active && host.status !== 'active'))
			throw new ConversationEmbedError(404, 'host-not-found');
	}
	if (input.requireSource && !input.sourceId)
		throw new ConversationEmbedError(400, 'source-not-found');
	if (input.sourceId) {
		const [source] = await database
			.select({ id: organizationSources.id, status: organizationSources.status })
			.from(organizationSources)
			.where(
				and(
					eq(organizationSources.organizationId, input.organizationId),
					eq(organizationSources.id, input.sourceId)
				)
			)
			.limit(1);
		if (!source || ((input.active || input.requireSource) && source.status !== 'active'))
			throw new ConversationEmbedError(404, 'source-not-found');
	}
};

export const createConversationEmbedsRepository = (
	database: OrganizationDb,
	authorization: OrganizationAuthorization
) => ({
	async getPolicy(organizationId: string) {
		await authorization.require(organizationId, { organization: ['update'] });
		return (await loadPolicy(database, organizationId)) ?? null;
	},

	async updatePolicy(input: {
		organizationId: string;
		mode: 'disabled' | 'allowlist' | 'anywhere';
		originRules?: string[];
		expectedUpdatedAt: Date | null;
	}) {
		await authorization.require(input.organizationId, {
			organization: ['update']
		});
		const normalized = normalizeRules(
			input.mode === 'allowlist'
				? { mode: 'allowlist', rules: input.originRules ?? [] }
				: { mode: input.mode }
		);
		const before = await loadPolicy(database, input.organizationId);
		if ((before?.updatedAt.getTime() ?? null) !== (input.expectedUpdatedAt?.getTime() ?? null))
			throw new ConversationEmbedError(409, 'stale');
		const now = nextUpdatedAt(before?.updatedAt);
		try {
			await database.transaction(async (transaction) => {
				if (before) {
					const [updated] = await transaction
						.update(conversationEmbedPolicies)
						.set({
							mode: normalized.mode,
							originRules: normalized.rules,
							updatedByUserId: authorization.user.id,
							updatedAt: now
						})
						.where(
							and(
								eq(conversationEmbedPolicies.organizationId, input.organizationId),
								eq(conversationEmbedPolicies.updatedAt, input.expectedUpdatedAt!)
							)
						)
						.returning({
							organizationId: conversationEmbedPolicies.organizationId
						});
					if (!updated) throw new ConversationEmbedError(409, 'stale');
				} else {
					await transaction.insert(conversationEmbedPolicies).values({
						organizationId: input.organizationId,
						mode: normalized.mode,
						originRules: normalized.rules,
						createdByUserId: authorization.user.id,
						updatedByUserId: authorization.user.id,
						createdAt: now,
						updatedAt: now
					});
				}
				const after = { mode: normalized.mode, originRules: normalized.rules };
				const event = before
					? createOrganizationEventRecord({
							organizationId: input.organizationId,
							actorType: 'user',
							actorId: authorization.user.id,
							eventType: 'conversation.embed-policy.updated',
							subjectType: 'conversation-embed-policy',
							subjectId: input.organizationId,
							data: {
								embedPolicy: { before: policySnapshot(before), after: policySnapshot(after) }
							},
							occurredAt: now
						})
					: createOrganizationEventRecord({
							organizationId: input.organizationId,
							actorType: 'user',
							actorId: authorization.user.id,
							eventType: 'conversation.embed-policy.created',
							subjectType: 'conversation-embed-policy',
							subjectId: input.organizationId,
							data: { embedPolicy: policySnapshot(after) },
							occurredAt: now
						});
				await transaction.insert(organizationEvents).values(event);
			});
		} catch (cause) {
			if (uniqueViolation(cause)) throw new ConversationEmbedError(409, 'stale');
			throw cause;
		}
		return (await loadPolicy(database, input.organizationId))!;
	},

	async getHost(organizationId: string, hostId: string) {
		await authorization.require(organizationId, { organization: ['update'] });
		const host = await loadHost(database, organizationId, hostId);
		if (!host) throw new ConversationEmbedError(404, 'host-not-found');
		return host;
	},

	async listHosts(organizationId: string) {
		await authorization.require(organizationId, { organization: ['update'] });
		const rows = await database
			.select({ id: conversationEmbedHosts.id })
			.from(conversationEmbedHosts)
			.where(eq(conversationEmbedHosts.organizationId, organizationId))
			.orderBy(asc(conversationEmbedHosts.name));
		const hosts = await Promise.all(rows.map(({ id }) => loadHost(database, organizationId, id)));
		return hosts.filter((host): host is NonNullable<typeof host> => Boolean(host));
	},

	async createHost(input: {
		organizationId: string;
		name: string;
		status?: 'active' | 'disabled';
		identityMode: 'juno_anonymous' | 'host_provided';
		exactOrigins: string[];
	}) {
		await authorization.require(input.organizationId, {
			organization: ['update']
		});
		const name = normalizeName(input.name);
		const exactOrigins = normalizeExactOrigins(input.exactOrigins);
		if (!exactOrigins.length) throw new ConversationEmbedError(400, 'invalid-origin-policy');
		const id = crypto.randomUUID();
		const now = new Date();
		const status = input.status ?? 'active';
		const snapshot = {
			name,
			status,
			identityMode: input.identityMode,
			exactOrigins
		};
		try {
			await database.transaction(async (transaction) => {
				await transaction.insert(conversationEmbedHosts).values({
					id,
					organizationId: input.organizationId,
					name,
					status,
					identityMode: input.identityMode,
					createdByUserId: authorization.user.id,
					updatedByUserId: authorization.user.id,
					createdAt: now,
					updatedAt: now
				});
				await transaction.insert(conversationEmbedHostOrigins).values(
					exactOrigins.map((origin) => ({
						organizationId: input.organizationId,
						hostId: id,
						origin,
						createdAt: now
					}))
				);
				await transaction.insert(organizationEvents).values(
					createOrganizationEventRecord({
						organizationId: input.organizationId,
						actorType: 'user',
						actorId: authorization.user.id,
						eventType: 'conversation.embed-host.created',
						subjectType: 'conversation-embed-host',
						subjectId: id,
						data: { embedHost: hostSnapshot(snapshot) },
						occurredAt: now
					})
				);
			});
		} catch (cause) {
			if (uniqueViolation(cause)) throw new ConversationEmbedError(409, 'conflict');
			throw cause;
		}
		return (await loadHost(database, input.organizationId, id))!;
	},

	async updateHost(input: {
		organizationId: string;
		hostId: string;
		expectedUpdatedAt: Date;
		name: string;
		status: 'active' | 'disabled';
		identityMode: 'juno_anonymous' | 'host_provided';
		exactOrigins: string[];
	}) {
		await authorization.require(input.organizationId, {
			organization: ['update']
		});
		const before = await loadHost(database, input.organizationId, input.hostId);
		if (!before) throw new ConversationEmbedError(404, 'host-not-found');
		if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime())
			throw new ConversationEmbedError(409, 'stale');
		const name = normalizeName(input.name);
		const exactOrigins = normalizeExactOrigins(input.exactOrigins);
		if (!exactOrigins.length) throw new ConversationEmbedError(400, 'invalid-origin-policy');
		const now = nextUpdatedAt(before.updatedAt);
		const after = {
			name,
			status: input.status,
			identityMode: input.identityMode,
			exactOrigins
		};
		try {
			await database.transaction(async (transaction) => {
				const [updated] = await transaction
					.update(conversationEmbedHosts)
					.set({
						name,
						status: input.status,
						identityMode: input.identityMode,
						updatedByUserId: authorization.user.id,
						updatedAt: now
					})
					.where(
						and(
							eq(conversationEmbedHosts.organizationId, input.organizationId),
							eq(conversationEmbedHosts.id, input.hostId),
							eq(conversationEmbedHosts.updatedAt, input.expectedUpdatedAt)
						)
					)
					.returning({ id: conversationEmbedHosts.id });
				if (!updated) throw new ConversationEmbedError(409, 'stale');
				await transaction
					.delete(conversationEmbedHostOrigins)
					.where(
						and(
							eq(conversationEmbedHostOrigins.organizationId, input.organizationId),
							eq(conversationEmbedHostOrigins.hostId, input.hostId)
						)
					);
				await transaction.insert(conversationEmbedHostOrigins).values(
					exactOrigins.map((origin) => ({
						organizationId: input.organizationId,
						hostId: input.hostId,
						origin,
						createdAt: now
					}))
				);
				await transaction.insert(organizationEvents).values(
					createOrganizationEventRecord({
						organizationId: input.organizationId,
						actorType: 'user',
						actorId: authorization.user.id,
						eventType: 'conversation.embed-host.updated',
						subjectType: 'conversation-embed-host',
						subjectId: input.hostId,
						data: {
							embedHost: {
								before: hostSnapshot(before),
								after: hostSnapshot(after)
							}
						},
						occurredAt: now
					})
				);
			});
		} catch (cause) {
			if (uniqueViolation(cause)) throw new ConversationEmbedError(409, 'conflict');
			throw cause;
		}
		return (await loadHost(database, input.organizationId, input.hostId))!;
	},

	async getDistributionConfiguration(organizationId: string, conversationId: string) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			conversation: ['publish']
		});
		await requireConversation(database, organizationId, conversationId, false);
		const [policy, hostRows, sources] = await Promise.all([
			loadPolicy(database, organizationId),
			database
				.select({ id: conversationEmbedHosts.id })
				.from(conversationEmbedHosts)
				.where(eq(conversationEmbedHosts.organizationId, organizationId))
				.orderBy(asc(conversationEmbedHosts.name)),
			database
				.select({
					id: organizationSources.id,
					name: organizationSources.name,
					slug: organizationSources.slug,
					status: organizationSources.status
				})
				.from(organizationSources)
				.where(eq(organizationSources.organizationId, organizationId))
				.orderBy(asc(organizationSources.name))
		]);
		const hosts = await Promise.all(
			hostRows.map(({ id }) => loadHost(database, organizationId, id))
		);
		return {
			policy: policy ?? null,
			hosts: hosts.filter((host): host is NonNullable<typeof host> => Boolean(host)),
			sources
		};
	},

	async getPlacement(organizationId: string, conversationId: string, placementId: string) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			conversation: ['publish']
		});
		const placement = await loadPlacement(database, organizationId, conversationId, placementId);
		if (!placement) throw new ConversationEmbedError(404, 'placement-not-found');
		return placement;
	},

	async listPlacements(organizationId: string, conversationId: string) {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			conversation: ['publish']
		});
		return database
			.select()
			.from(conversationEmbedPlacements)
			.where(
				and(
					eq(conversationEmbedPlacements.organizationId, organizationId),
					eq(conversationEmbedPlacements.conversationId, conversationId)
				)
			)
			.orderBy(asc(conversationEmbedPlacements.name));
	},

	async createPlacement(input: {
		organizationId: string;
		conversationId: string;
		name: string;
		hostId?: string | null;
		status?: 'active' | 'disabled';
		originRules?: string[] | null;
		sourceId?: string | null;
		channel?: string | null;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			conversation: ['publish']
		});
		if (input.hostId) throw new ConversationEmbedError(400, 'invalid-host');
		const name = normalizeDescription(input.name);
		const status = input.status ?? 'active';
		const channel = normalizeChannel(input.channel);
		const rules = placementOrigins(input.originRules);
		await validateReferences(database, {
			...input,
			requireSource: true,
			active: status === 'active'
		});
		for (let attempt = 0; attempt < 3; attempt++) {
			const id = crypto.randomUUID();
			const locator = randomOpaque();
			const now = new Date();
			const placement = {
				name,
				authorizationMode: 'conversation' as const,
				hostId: null,
				status,
				originRules: rules,
				sourceId: input.sourceId ?? null,
				channel,
				securityGeneration: 1
			};
			try {
				await database.transaction(async (transaction) => {
					await transaction.insert(conversationEmbedPlacements).values({
						id,
						organizationId: input.organizationId,
						conversationId: input.conversationId,
						...placement,
						locator,
						disabledAt: status === 'disabled' ? now : null,
						createdByUserId: authorization.user.id,
						updatedByUserId: authorization.user.id,
						createdAt: now,
						updatedAt: now
					});
					await transaction.insert(organizationEvents).values(
						createOrganizationEventRecord({
							organizationId: input.organizationId,
							conversationId: input.conversationId,
							actorType: 'user',
							actorId: authorization.user.id,
							eventType: 'conversation.embed-placement.created',
							subjectType: 'conversation-embed-placement',
							subjectId: id,
							data: { embedPlacement: placementSnapshot(placement) },
							occurredAt: now
						})
					);
				});
				return (await loadPlacement(database, input.organizationId, input.conversationId, id))!;
			} catch (cause) {
				if (!uniqueViolation(cause) || attempt === 2)
					throw uniqueViolation(cause) ? new ConversationEmbedError(409, 'conflict') : cause;
			}
		}
		throw new ConversationEmbedError(409, 'conflict');
	},

	async updatePlacement(input: {
		organizationId: string;
		conversationId: string;
		placementId: string;
		expectedUpdatedAt: Date;
		name: string;
		hostId?: string | null;
		originRules?: string[] | null;
		sourceId?: string | null;
		channel?: string | null;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			conversation: ['publish']
		});
		const before = await loadPlacement(
			database,
			input.organizationId,
			input.conversationId,
			input.placementId
		);
		if (!before) throw new ConversationEmbedError(404, 'placement-not-found');
		if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime())
			throw new ConversationEmbedError(409, 'stale');
		requireEditablePlacement(before);
		if (before.authorizationMode === 'conversation' && input.hostId)
			throw new ConversationEmbedError(400, 'invalid-host');
		const name = normalizeDescription(input.name);
		const channel = normalizeChannel(input.channel);
		const rules = placementOrigins(input.originRules);
		if (
			before.authorizationMode === 'legacy' &&
			((input.hostId ?? null) !== before.hostId ||
				JSON.stringify(rules) !== JSON.stringify(placementOrigins(before.originRules)))
		)
			throw new ConversationEmbedError(400, 'legacy-placement');
		await validateReferences(database, {
			...input,
			requireSource: true,
			active: before.status === 'active'
		});
		const now = nextUpdatedAt(before.updatedAt);
		const after = {
			...before,
			name,
			hostId: input.hostId ?? null,
			originRules: rules,
			sourceId: input.sourceId ?? null,
			channel
		};
		await database.transaction(async (transaction) => {
			const [updated] = await transaction
				.update(conversationEmbedPlacements)
				.set({
					name,
					hostId: after.hostId,
					originRules: rules,
					sourceId: after.sourceId,
					channel,
					updatedByUserId: authorization.user.id,
					updatedAt: now
				})
				.where(
					and(
						eq(conversationEmbedPlacements.organizationId, input.organizationId),
						eq(conversationEmbedPlacements.conversationId, input.conversationId),
						eq(conversationEmbedPlacements.id, input.placementId),
						eq(conversationEmbedPlacements.updatedAt, input.expectedUpdatedAt)
					)
				)
				.returning({ id: conversationEmbedPlacements.id });
			if (!updated) throw new ConversationEmbedError(409, 'stale');
			await transaction.insert(organizationEvents).values(
				createOrganizationEventRecord({
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'user',
					actorId: authorization.user.id,
					eventType: 'conversation.embed-placement.updated',
					subjectType: 'conversation-embed-placement',
					subjectId: input.placementId,
					data: {
						embedPlacement: {
							before: placementSnapshot(before),
							after: placementSnapshot(after)
						}
					},
					occurredAt: now
				})
			);
		});
		return (await loadPlacement(
			database,
			input.organizationId,
			input.conversationId,
			input.placementId
		))!;
	},

	async setPlacementStatus(input: {
		organizationId: string;
		conversationId: string;
		placementId: string;
		status: 'active' | 'disabled';
		expectedUpdatedAt: Date;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			conversation: ['publish']
		});
		const before = await loadPlacement(
			database,
			input.organizationId,
			input.conversationId,
			input.placementId
		);
		if (!before) throw new ConversationEmbedError(404, 'placement-not-found');
		if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime())
			throw new ConversationEmbedError(409, 'stale');
		// Revocation must remain possible even when legacy configuration cannot be edited.
		if (input.status === 'active') requireEditablePlacement(before);
		if (before.status === input.status) return before;
		if (input.status === 'active')
			await validateReferences(database, {
				organizationId: input.organizationId,
				conversationId: input.conversationId,
				hostId: before.hostId,
				sourceId: before.sourceId,
				requireSource: true,
				active: true
			});
		const now = nextUpdatedAt(before.updatedAt);
		await database.transaction(async (transaction) => {
			const [updated] = await transaction
				.update(conversationEmbedPlacements)
				.set({
					status: input.status,
					disabledAt: input.status === 'disabled' ? now : null,
					updatedByUserId: authorization.user.id,
					updatedAt: now
				})
				.where(
					and(
						eq(conversationEmbedPlacements.organizationId, input.organizationId),
						eq(conversationEmbedPlacements.conversationId, input.conversationId),
						eq(conversationEmbedPlacements.id, input.placementId),
						eq(conversationEmbedPlacements.updatedAt, input.expectedUpdatedAt)
					)
				)
				.returning({ id: conversationEmbedPlacements.id });
			if (!updated) throw new ConversationEmbedError(409, 'stale');
			await transaction.insert(organizationEvents).values(
				createOrganizationEventRecord({
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'user',
					actorId: authorization.user.id,
					eventType: 'conversation.embed-placement.status-updated',
					subjectType: 'conversation-embed-placement',
					subjectId: input.placementId,
					data: {
						embedPlacement: {
							statusBefore: before.status,
							statusAfter: input.status
						}
					},
					occurredAt: now
				})
			);
		});
		return (await loadPlacement(
			database,
			input.organizationId,
			input.conversationId,
			input.placementId
		))!;
	},

	async rotateLocator(input: {
		organizationId: string;
		conversationId: string;
		placementId: string;
		expectedUpdatedAt: Date;
	}) {
		return rotateSecurity(database, authorization, input, true);
	},
	async advanceSecurityGeneration(input: {
		organizationId: string;
		conversationId: string;
		placementId: string;
		expectedUpdatedAt: Date;
	}) {
		return rotateSecurity(database, authorization, input, false);
	}
});

const rotateSecurity = async (
	database: OrganizationDb,
	authorization: OrganizationAuthorization,
	input: {
		organizationId: string;
		conversationId: string;
		placementId: string;
		expectedUpdatedAt: Date;
	},
	locator: boolean
) => {
	await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
		conversation: ['publish']
	});
	const before = await loadPlacement(
		database,
		input.organizationId,
		input.conversationId,
		input.placementId
	);
	if (!before) throw new ConversationEmbedError(404, 'placement-not-found');
	if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime())
		throw new ConversationEmbedError(409, 'stale');
	// Rotation revokes locators/credentials without changing configuration or authorization.
	const now = nextUpdatedAt(before.updatedAt);
	const generation = before.securityGeneration + 1;
	await database.transaction(async (transaction) => {
		const [updated] = await transaction
			.update(conversationEmbedPlacements)
			.set({
				...(locator ? { locator: randomOpaque() } : {}),
				securityGeneration: generation,
				updatedByUserId: authorization.user.id,
				updatedAt: now
			})
			.where(
				and(
					eq(conversationEmbedPlacements.organizationId, input.organizationId),
					eq(conversationEmbedPlacements.conversationId, input.conversationId),
					eq(conversationEmbedPlacements.id, input.placementId),
					eq(conversationEmbedPlacements.updatedAt, input.expectedUpdatedAt)
				)
			)
			.returning({ id: conversationEmbedPlacements.id });
		if (!updated) throw new ConversationEmbedError(409, 'stale');
		const event = locator
			? createOrganizationEventRecord({
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'user',
					actorId: authorization.user.id,
					eventType: 'conversation.embed-placement.locator-rotated',
					subjectType: 'conversation-embed-placement',
					subjectId: input.placementId,
					data: { embedPlacement: { securityGeneration: generation } },
					occurredAt: now
				})
			: createOrganizationEventRecord({
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'user',
					actorId: authorization.user.id,
					eventType: 'conversation.embed-placement.security-generation-advanced',
					subjectType: 'conversation-embed-placement',
					subjectId: input.placementId,
					data: {
						embedPlacement: {
							generationBefore: before.securityGeneration,
							generationAfter: generation
						}
					},
					occurredAt: now
				});
		await transaction.insert(organizationEvents).values(event);
	});
	return (await loadPlacement(
		database,
		input.organizationId,
		input.conversationId,
		input.placementId
	))!;
};
