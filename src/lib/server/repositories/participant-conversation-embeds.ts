import {
	intersectOriginPolicies,
	matchOriginPolicy,
	normalizeOriginPolicy,
	parseOriginRule,
	serializeFrameAncestors,
	type OriginPolicy
} from '$lib/embed/origin-rules';
import { normalizePlacementOrigins } from '$lib/embed/placement-origins';
import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationEmbedHostOrigins,
	conversationEmbedHostSubjectMappings,
	conversationEmbedHosts,
	conversationEmbedPlacements,
	conversationEmbedPolicies,
	conversationEmbedResumeCredentials,
	conversations,
	organizationSources,
	participants
} from '$lib/server/db/organization/schema';
import { and, eq, gt, isNull } from 'drizzle-orm';

export type ParticipantConversationEmbedErrorCode =
	| 'not-found'
	| 'origin-not-allowed'
	| 'credential-invalid'
	| 'participant-not-found'
	| 'host-identity-unavailable'
	| 'invalid-subject';

export class ParticipantConversationEmbedError extends Error {
	constructor(readonly code: ParticipantConversationEmbedErrorCode) {
		super(code);
	}
}

export type ExternalSubjectDigester = {
	readonly keyVersion: number;
	digest(input: {
		organizationId: string;
		hostId: string;
		externalSubject: string;
	}): Promise<string>;
};

const hex = (bytes: ArrayBuffer) =>
	Array.from(new Uint8Array(bytes), (value) => value.toString(16).padStart(2, '0')).join('');

export const createHmacExternalSubjectDigester = (
	key: string | Uint8Array,
	keyVersion: number
): ExternalSubjectDigester => {
	if (!Number.isSafeInteger(keyVersion) || keyVersion < 1)
		throw new TypeError('A positive key version is required');
	const keyBytes = Uint8Array.from(typeof key === 'string' ? new TextEncoder().encode(key) : key);
	if (keyBytes.byteLength < 32)
		throw new TypeError('The external-subject HMAC key must contain at least 256 bits');
	const cryptoKey = crypto.subtle.importKey(
		'raw',
		keyBytes,
		{ name: 'HMAC', hash: 'SHA-256' },
		false,
		['sign']
	);
	return {
		keyVersion,
		async digest(input) {
			const imported = await cryptoKey;
			const payload = JSON.stringify([input.organizationId, input.hostId, input.externalSubject]);
			return hex(await crypto.subtle.sign('HMAC', imported, new TextEncoder().encode(payload)));
		}
	};
};

const exactOrigin = (value: string) => {
	try {
		const parsed = parseOriginRule(value);
		if (parsed.kind !== 'exact') throw new TypeError('Expected exact origin');
		return parsed.value;
	} catch {
		throw new ParticipantConversationEmbedError('origin-not-allowed');
	}
};

const storedPolicy = (
	mode: 'disabled' | 'allowlist' | 'anywhere',
	rules: string[]
): OriginPolicy =>
	mode === 'allowlist' ? normalizeOriginPolicy({ mode, rules }) : normalizeOriginPolicy({ mode });

const randomCredential = () => {
	const bytes = crypto.getRandomValues(new Uint8Array(32));
	return btoa(String.fromCharCode(...bytes))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replace(/=+$/, '');
};
const credentialHash = async (credential: string) =>
	hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(credential)));

const uniqueViolation = (cause: unknown): boolean =>
	Boolean(
		cause &&
		typeof cause === 'object' &&
		(('code' in cause && cause.code === '23505') ||
			('cause' in cause && uniqueViolation(cause.cause)))
	);

export type ResolvedConversationEmbed = {
	organizationId: string;
	conversationId: string;
	placementId: string;
	hostId: string | null;
	sourceId: string | null;
	sourceSlug: string | null;
	channel: string | null;
	securityGeneration: number;
	origin: string;
	frameAncestors: string;
	hostIdentityEligible: boolean;
};

const resolve = async (
	database: OrganizationDb,
	input: {
		organizationId: string;
		conversationId: string;
		locator: string;
		origin?: string;
	}
): Promise<ResolvedConversationEmbed> => {
	const origin = input.origin ? exactOrigin(input.origin) : '';
	const [placement] = await database
		.select()
		.from(conversationEmbedPlacements)
		.where(
			and(
				eq(conversationEmbedPlacements.organizationId, input.organizationId),
				eq(conversationEmbedPlacements.conversationId, input.conversationId),
				eq(conversationEmbedPlacements.locator, input.locator),
				eq(conversationEmbedPlacements.status, 'active')
			)
		)
		.limit(1);
	if (!placement) throw new ParticipantConversationEmbedError('not-found');
	const standalone = placement.authorizationMode === 'conversation';
	if (placement.authorizationMode !== 'legacy' && !standalone)
		throw new ParticipantConversationEmbedError('not-found');
	let conversationOrigins: string[] = [];
	if (standalone) {
		if (!placement.sourceId || placement.hostId)
			throw new ParticipantConversationEmbedError('not-found');
		try {
			conversationOrigins = normalizePlacementOrigins(placement.originRules);
		} catch {
			throw new ParticipantConversationEmbedError('not-found');
		}
	}

	const [[conversation], [policy], host, [source]] = await Promise.all([
		database
			.select({
				id: conversations.id,
				accessMode: conversations.accessMode,
				authenticationRequired: conversations.authenticationRequired,
				status: conversations.status
			})
			.from(conversations)
			.where(
				and(
					eq(conversations.organizationId, input.organizationId),
					eq(conversations.id, input.conversationId)
				)
			)
			.limit(1),
		database
			.select()
			.from(conversationEmbedPolicies)
			.where(eq(conversationEmbedPolicies.organizationId, input.organizationId))
			.limit(1),
		placement.hostId
			? database
					.select()
					.from(conversationEmbedHosts)
					.where(
						and(
							eq(conversationEmbedHosts.organizationId, input.organizationId),
							eq(conversationEmbedHosts.id, placement.hostId)
						)
					)
					.limit(1)
					.then(([row]) => row)
			: Promise.resolve(undefined),
		placement.sourceId
			? database
					.select({
						id: organizationSources.id,
						slug: organizationSources.slug,
						status: organizationSources.status
					})
					.from(organizationSources)
					.where(
						and(
							eq(organizationSources.organizationId, input.organizationId),
							eq(organizationSources.id, placement.sourceId)
						)
					)
					.limit(1)
			: Promise.resolve([])
	]);
	if (
		!conversation ||
		conversation.accessMode === 'private' ||
		conversation.authenticationRequired ||
		(conversation.status !== 'open' && conversation.status !== 'closed') ||
		(!standalone && !policy) ||
		(placement.hostId && (!host || host.status !== 'active')) ||
		(placement.sourceId && (!source || source.status !== 'active'))
	) {
		throw new ParticipantConversationEmbedError('not-found');
	}

	// Only explicitly new conversation-mode placements bypass the historical organization gate.
	// Legacy records retain the exact same policy/host intersection and identity eligibility.
	const organizationPolicy = standalone
		? normalizeOriginPolicy({ mode: 'anywhere' })
		: storedPolicy(policy!.mode, policy!.originRules);
	const placementPolicy = standalone
		? normalizeOriginPolicy({ mode: 'allowlist', rules: conversationOrigins })
		: placement.originRules
			? normalizeOriginPolicy({ mode: 'allowlist', rules: placement.originRules })
			: normalizeOriginPolicy({ mode: 'anywhere' });
	let effective = intersectOriginPolicies(organizationPolicy, placementPolicy);
	let hostOrigins: string[] = [];
	if (host) {
		hostOrigins = (
			await database
				.select({ origin: conversationEmbedHostOrigins.origin })
				.from(conversationEmbedHostOrigins)
				.where(
					and(
						eq(conversationEmbedHostOrigins.organizationId, input.organizationId),
						eq(conversationEmbedHostOrigins.hostId, host.id)
					)
				)
		).map(({ origin: value }) => value);
		effective = intersectOriginPolicies(
			effective,
			normalizeOriginPolicy({ mode: 'allowlist', rules: hostOrigins })
		);
	}
	if (effective.mode === 'disabled') throw new ParticipantConversationEmbedError('not-found');
	const match = origin ? matchOriginPolicy(effective, origin) : null;
	if (match && !match.allowed) throw new ParticipantConversationEmbedError('origin-not-allowed');

	const organizationMatch = origin ? matchOriginPolicy(organizationPolicy, origin) : null;
	const placementMatch = origin ? matchOriginPolicy(placementPolicy, origin) : null;
	const hostIdentityEligible = Boolean(
		!standalone &&
		origin &&
		host &&
		host.identityMode === 'host_provided' &&
		organizationPolicy.mode === 'allowlist' &&
		organizationMatch?.matchedBy === 'exact' &&
		placementMatch?.matchedBy !== 'wildcard' &&
		hostOrigins.includes(origin)
	);
	return {
		organizationId: input.organizationId,
		conversationId: input.conversationId,
		placementId: placement.id,
		hostId: placement.hostId,
		sourceId: placement.sourceId,
		sourceSlug: source?.slug ?? null,
		channel: placement.channel,
		securityGeneration: placement.securityGeneration,
		origin,
		frameAncestors: serializeFrameAncestors(effective),
		hostIdentityEligible
	};
};

const ensureParticipant = async (
	database: OrganizationDb,
	organizationId: string,
	participantId: string
) => {
	const [participant] = await database
		.select({ id: participants.id, status: participants.status })
		.from(participants)
		.where(and(eq(participants.organizationId, organizationId), eq(participants.id, participantId)))
		.limit(1);
	if (!participant || participant.status === 'detached' || participant.status === 'merged')
		throw new ParticipantConversationEmbedError('participant-not-found');
	return participant;
};

const issue = async (
	database: OrganizationDb,
	resolved: ResolvedConversationEmbed,
	participantId: string,
	ttlMs: number,
	now: Date
) => {
	await ensureParticipant(database, resolved.organizationId, participantId);
	const boundedTtl = Math.min(Math.max(ttlMs, 60_000), 90 * 24 * 60 * 60 * 1000);
	for (let attempt = 0; attempt < 3; attempt++) {
		const credential = randomCredential();
		const hash = await credentialHash(credential);
		const expiresAt = new Date(now.getTime() + boundedTtl);
		try {
			await database.insert(conversationEmbedResumeCredentials).values({
				id: crypto.randomUUID(),
				organizationId: resolved.organizationId,
				placementId: resolved.placementId,
				participantId,
				origin: resolved.origin,
				credentialHash: hash,
				securityGeneration: resolved.securityGeneration,
				expiresAt,
				createdAt: now
			});
			return { credential, expiresAt };
		} catch (cause) {
			if (!uniqueViolation(cause) || attempt === 2) throw cause;
		}
	}
	throw new Error('Unable to allocate resume credential');
};

const normalizeSubject = (value: string) => {
	if (!value || value.length > 500 || value.includes('@') || /[\p{Cc}\s]/u.test(value))
		throw new ParticipantConversationEmbedError('invalid-subject');
	return value;
};

const assertCredentialShape = (credential: string) => {
	if (credential.length < 32 || credential.length > 512 || !/^[A-Za-z0-9_-]+$/.test(credential))
		throw new ParticipantConversationEmbedError('credential-invalid');
};

export const createParticipantConversationEmbedsRepository = (
	database: OrganizationDb,
	digester?: ExternalSubjectDigester
) => ({
	resolveFramePolicy(input: { organizationId: string; conversationId: string; locator: string }) {
		return resolve(database, input);
	},

	resolvePlacement(input: {
		organizationId: string;
		conversationId: string;
		locator: string;
		origin: string;
	}) {
		return resolve(database, input);
	},

	async issueResumeCredential(input: {
		organizationId: string;
		conversationId: string;
		locator: string;
		origin: string;
		participantId: string;
		ttlMs?: number;
		now?: Date;
	}) {
		const resolved = await resolve(database, input);
		return issue(
			database,
			resolved,
			input.participantId,
			input.ttlMs ?? 30 * 24 * 60 * 60 * 1000,
			input.now ?? new Date()
		);
	},

	async redeemResumeCredential(input: {
		organizationId: string;
		conversationId: string;
		locator: string;
		origin: string;
		credential: string;
		renewBeforeMs?: number;
		renewalTtlMs?: number;
		now?: Date;
	}) {
		const resolved = await resolve(database, input);
		assertCredentialShape(input.credential);
		const now = input.now ?? new Date();
		const hash = await credentialHash(input.credential);
		const [credential] = await database
			.update(conversationEmbedResumeCredentials)
			.set({ lastUsedAt: now })
			.where(
				and(
					eq(conversationEmbedResumeCredentials.organizationId, input.organizationId),
					eq(conversationEmbedResumeCredentials.placementId, resolved.placementId),
					eq(conversationEmbedResumeCredentials.origin, resolved.origin),
					eq(conversationEmbedResumeCredentials.credentialHash, hash),
					eq(conversationEmbedResumeCredentials.securityGeneration, resolved.securityGeneration),
					isNull(conversationEmbedResumeCredentials.revokedAt),
					gt(conversationEmbedResumeCredentials.expiresAt, now)
				)
			)
			.returning({
				participantId: conversationEmbedResumeCredentials.participantId,
				expiresAt: conversationEmbedResumeCredentials.expiresAt
			});
		if (!credential) throw new ParticipantConversationEmbedError('credential-invalid');
		const canonical = await canonicalParticipant(
			database,
			input.organizationId,
			credential.participantId
		);
		const renewBeforeMs = Math.max(0, input.renewBeforeMs ?? 3 * 24 * 60 * 60 * 1000);
		const renewal =
			credential.expiresAt.getTime() - now.getTime() <= renewBeforeMs
				? await issue(
						database,
						resolved,
						canonical.id,
						input.renewalTtlMs ?? 30 * 24 * 60 * 60 * 1000,
						now
					)
				: null;
		return {
			participantId: canonical.id,
			expiresAt: credential.expiresAt,
			renewal
		};
	},

	async revokeResumeCredential(input: {
		organizationId: string;
		conversationId: string;
		locator: string;
		origin: string;
		credential: string;
		now?: Date;
	}) {
		const resolved = await resolve(database, input);
		assertCredentialShape(input.credential);
		const hash = await credentialHash(input.credential);
		const [revoked] = await database
			.update(conversationEmbedResumeCredentials)
			.set({ revokedAt: input.now ?? new Date() })
			.where(
				and(
					eq(conversationEmbedResumeCredentials.organizationId, input.organizationId),
					eq(conversationEmbedResumeCredentials.placementId, resolved.placementId),
					eq(conversationEmbedResumeCredentials.origin, resolved.origin),
					eq(conversationEmbedResumeCredentials.credentialHash, hash),
					isNull(conversationEmbedResumeCredentials.revokedAt)
				)
			)
			.returning({ id: conversationEmbedResumeCredentials.id });
		return Boolean(revoked);
	},

	async resolveHostSubject(input: {
		organizationId: string;
		conversationId: string;
		locator: string;
		origin: string;
		externalSubject: string;
	}) {
		if (!digester) throw new ParticipantConversationEmbedError('host-identity-unavailable');
		const resolved = await resolve(database, input);
		if (!resolved.hostId || !resolved.hostIdentityEligible)
			throw new ParticipantConversationEmbedError('host-identity-unavailable');
		const externalSubject = normalizeSubject(input.externalSubject);
		const digest = await digester.digest({
			organizationId: input.organizationId,
			hostId: resolved.hostId,
			externalSubject
		});
		if (!/^[0-9a-f]{64}$/.test(digest))
			throw new TypeError('External-subject digester must return a SHA-256 hex digest');
		return database.transaction(async (transaction) => {
			const [existing] = await transaction
				.select({
					participantId: conversationEmbedHostSubjectMappings.participantId
				})
				.from(conversationEmbedHostSubjectMappings)
				.where(
					and(
						eq(conversationEmbedHostSubjectMappings.organizationId, input.organizationId),
						eq(conversationEmbedHostSubjectMappings.hostId, resolved.hostId!),
						eq(conversationEmbedHostSubjectMappings.keyVersion, digester.keyVersion),
						eq(conversationEmbedHostSubjectMappings.externalSubjectDigest, digest)
					)
				)
				.limit(1);
			if (existing)
				return canonicalParticipant(
					transaction as unknown as OrganizationDb,
					input.organizationId,
					existing.participantId
				);
			const participantId = `participant_${crypto.randomUUID()}`;
			await transaction.insert(participants).values({
				id: participantId,
				organizationId: input.organizationId,
				status: 'anonymous'
			});
			const [mapping] = await transaction
				.insert(conversationEmbedHostSubjectMappings)
				.values({
					id: crypto.randomUUID(),
					organizationId: input.organizationId,
					hostId: resolved.hostId!,
					externalSubjectDigest: digest,
					participantId,
					keyVersion: digester.keyVersion
				})
				.onConflictDoNothing()
				.returning({
					participantId: conversationEmbedHostSubjectMappings.participantId
				});
			if (mapping) return { id: participantId, created: true };
			const [winner] = await transaction
				.select({
					participantId: conversationEmbedHostSubjectMappings.participantId
				})
				.from(conversationEmbedHostSubjectMappings)
				.where(
					and(
						eq(conversationEmbedHostSubjectMappings.organizationId, input.organizationId),
						eq(conversationEmbedHostSubjectMappings.hostId, resolved.hostId!),
						eq(conversationEmbedHostSubjectMappings.keyVersion, digester.keyVersion),
						eq(conversationEmbedHostSubjectMappings.externalSubjectDigest, digest)
					)
				)
				.limit(1);
			if (!winner) throw new Error('Host subject mapping could not be resolved');
			await transaction
				.delete(participants)
				.where(
					and(
						eq(participants.organizationId, input.organizationId),
						eq(participants.id, participantId)
					)
				);
			return canonicalParticipant(
				transaction as unknown as OrganizationDb,
				input.organizationId,
				winner.participantId
			);
		});
	}
});

const canonicalParticipant = async (
	database: OrganizationDb,
	organizationId: string,
	participantId: string
) => {
	let id = participantId;
	for (let depth = 0; depth < 20; depth++) {
		const [participant] = await database
			.select({
				id: participants.id,
				status: participants.status,
				mergedIntoId: participants.mergedIntoId
			})
			.from(participants)
			.where(and(eq(participants.organizationId, organizationId), eq(participants.id, id)))
			.limit(1);
		if (!participant) throw new ParticipantConversationEmbedError('participant-not-found');
		if (participant.status !== 'merged' || !participant.mergedIntoId)
			return { id: participant.id, created: false };
		id = participant.mergedIntoId;
	}
	throw new Error('Participant merge chain is invalid');
};
