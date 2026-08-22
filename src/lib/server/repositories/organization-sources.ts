import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	organizationEvents,
	organizationSources,
	organizationSourceTags
} from '$lib/server/db/organization/schema';
import { createOrganizationEventRecord } from '$lib/server/organization-events';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { and, asc, eq, ilike, inArray, sql } from 'drizzle-orm';

export type OrganizationSource = {
	id: string;
	organizationId: string;
	name: string;
	slug: string;
	status: 'active' | 'disabled';
	note: string | null;
	tags: string[];
	createdAt: Date;
	updatedAt: Date;
};

export type OrganizationSourceErrorCode =
	'invalid-name' | 'note-too-long' | 'invalid-tags' | 'not-found' | 'stale';

export class OrganizationSourceError extends Error {
	constructor(
		readonly status: 400 | 404 | 409,
		readonly code: OrganizationSourceErrorCode
	) {
		super(code);
	}
}

const sourceNameMaxLength = 120;
const sourceNoteMaxLength = 2_000;
const sourceTagMaxLength = 50;
const sourceTagLimit = 20;

const normalizeName = (value: string) => {
	const name = value.trim();
	if (!name || name.length > sourceNameMaxLength) {
		throw new OrganizationSourceError(400, 'invalid-name');
	}
	return name;
};

const normalizeNote = (value: string | null | undefined) => {
	const note = value?.trim() || null;
	if (note && note.length > sourceNoteMaxLength) {
		throw new OrganizationSourceError(400, 'note-too-long');
	}
	return note;
};

const normalizeTags = (values: string[]) => {
	const tags = [...new Set(values.map((value) => value.trim()).filter(Boolean))];
	if (tags.length > sourceTagLimit || tags.some((tag) => tag.length > sourceTagMaxLength)) {
		throw new OrganizationSourceError(400, 'invalid-tags');
	}
	return tags.sort();
};

export const sourceSlugBase = (name: string) =>
	name
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '') || 'source';

const eventSnapshot = (source: Pick<OrganizationSource, 'name' | 'slug' | 'status' | 'tags'>) => ({
	name: source.name,
	slug: source.slug,
	status: source.status,
	tags: source.tags
});

const isUniqueViolation = (cause: unknown): boolean => {
	if (!cause || typeof cause !== 'object') return false;
	if ('code' in cause && cause.code === '23505') return true;
	return 'cause' in cause && isUniqueViolation(cause.cause);
};

const loadSources = async (
	database: OrganizationDb,
	organizationId: string,
	where?: ReturnType<typeof and>
): Promise<OrganizationSource[]> => {
	const rows = await database
		.select()
		.from(organizationSources)
		.where(where ?? eq(organizationSources.organizationId, organizationId))
		.orderBy(asc(sql`lower(${organizationSources.name})`), asc(organizationSources.id));
	if (rows.length === 0) return [];
	const tagRows = await database
		.select({ sourceId: organizationSourceTags.sourceId, tag: organizationSourceTags.tag })
		.from(organizationSourceTags)
		.where(
			and(
				eq(organizationSourceTags.organizationId, organizationId),
				inArray(
					organizationSourceTags.sourceId,
					rows.map(({ id }) => id)
				)
			)
		)
		.orderBy(asc(organizationSourceTags.tag));
	const tagsBySource = Map.groupBy(tagRows, ({ sourceId }) => sourceId);
	return rows.map((source) => ({
		...source,
		tags:
			tagsBySource
				.get(source.id)
				?.map(({ tag }) => tag)
				.sort() ?? []
	}));
};

const loadSource = async (database: OrganizationDb, organizationId: string, sourceId: string) =>
	(
		await loadSources(
			database,
			organizationId,
			and(
				eq(organizationSources.organizationId, organizationId),
				eq(organizationSources.id, sourceId)
			)
		)
	)[0];

export const createOrganizationSourcesRepository = (
	database: OrganizationDb,
	authorization: OrganizationAuthorization
) => ({
	async list(
		organizationId: string,
		filters: {
			search?: string;
			status?: 'active' | 'disabled';
			tag?: string;
		} = {}
	) {
		await authorization.require(organizationId, { source: ['read'] });
		const conditions = [eq(organizationSources.organizationId, organizationId)];
		const search = filters.search?.trim();
		if (search) conditions.push(ilike(organizationSources.name, `%${search}%`));
		if (filters.status) conditions.push(eq(organizationSources.status, filters.status));
		if (filters.tag?.trim()) {
			conditions.push(sql`exists (
				select 1 from ${organizationSourceTags}
				where ${organizationSourceTags.organizationId} = ${organizationSources.organizationId}
					and ${organizationSourceTags.sourceId} = ${organizationSources.id}
					and ${organizationSourceTags.tag} = ${filters.tag.trim()}
			)`);
		}
		return loadSources(database, organizationId, and(...conditions));
	},

	async get(organizationId: string, sourceId: string) {
		await authorization.require(organizationId, { source: ['read'] });
		const source = await loadSource(database, organizationId, sourceId);
		if (!source) throw new OrganizationSourceError(404, 'not-found');
		return source;
	},

	async create(input: {
		organizationId: string;
		name: string;
		note?: string | null;
		tags?: string[];
	}) {
		await authorization.require(input.organizationId, { source: ['edit'] });
		const name = normalizeName(input.name);
		const note = normalizeNote(input.note);
		const tags = normalizeTags(input.tags ?? []);
		const baseSlug = sourceSlugBase(name);
		const sourceId = crypto.randomUUID();
		const occurredAt = new Date();
		for (let suffix = 1; suffix <= 100; suffix += 1) {
			const slug = suffix === 1 ? baseSlug : `${baseSlug}-${suffix}`;
			try {
				await database.transaction(async (transaction) => {
					await transaction.insert(organizationSources).values({
						id: sourceId,
						organizationId: input.organizationId,
						name,
						slug,
						note,
						createdAt: occurredAt,
						updatedAt: occurredAt
					});
					if (tags.length) {
						await transaction
							.insert(organizationSourceTags)
							.values(tags.map((tag) => ({ organizationId: input.organizationId, sourceId, tag })));
					}
					await transaction.insert(organizationEvents).values([
						createOrganizationEventRecord({
							organizationId: input.organizationId,
							actorType: 'user',
							actorId: authorization.user.id,
							eventType: 'source.created',
							subjectType: 'source',
							subjectId: sourceId,
							data: { source: { name, slug, status: 'active', tags } },
							occurredAt
						}),
						...(note
							? [
									createOrganizationEventRecord({
										organizationId: input.organizationId,
										actorType: 'user',
										actorId: authorization.user.id,
										eventType: 'source.note.updated',
										subjectType: 'source',
										subjectId: sourceId,
										data: { sourceNote: { before: null, after: note } },
										occurredAt
									})
								]
							: [])
					]);
				});
				return (await loadSource(database, input.organizationId, sourceId))!;
			} catch (cause) {
				if (!isUniqueViolation(cause)) throw cause;
			}
		}
		throw new Error('Unable to allocate a unique source slug.');
	},

	async update(input: {
		organizationId: string;
		sourceId: string;
		expectedUpdatedAt: Date;
		name: string;
		note?: string | null;
		tags: string[];
	}) {
		await authorization.require(input.organizationId, { source: ['edit'] });
		const before = await loadSource(database, input.organizationId, input.sourceId);
		if (!before) throw new OrganizationSourceError(404, 'not-found');
		if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
			throw new OrganizationSourceError(409, 'stale');
		}
		const name = normalizeName(input.name);
		const note = normalizeNote(input.note);
		const tags = normalizeTags(input.tags);
		const now = new Date();
		const presentationChanged = before.name !== name || !arraysEqual(before.tags, tags);
		const noteChanged = before.note !== note;
		if (!presentationChanged && !noteChanged) return before;
		await database.transaction(async (transaction) => {
			const [updated] = await transaction
				.update(organizationSources)
				.set({ name, note, updatedAt: now })
				.where(
					and(
						eq(organizationSources.organizationId, input.organizationId),
						eq(organizationSources.id, input.sourceId),
						eq(organizationSources.updatedAt, input.expectedUpdatedAt)
					)
				)
				.returning({ id: organizationSources.id });
			if (!updated) throw new OrganizationSourceError(409, 'stale');
			await transaction
				.delete(organizationSourceTags)
				.where(
					and(
						eq(organizationSourceTags.organizationId, input.organizationId),
						eq(organizationSourceTags.sourceId, input.sourceId)
					)
				);
			if (tags.length) {
				await transaction.insert(organizationSourceTags).values(
					tags.map((tag) => ({
						organizationId: input.organizationId,
						sourceId: input.sourceId,
						tag
					}))
				);
			}
			const after = { ...before, name, note, tags, updatedAt: now };
			await transaction.insert(organizationEvents).values([
				...(presentationChanged
					? [
							createOrganizationEventRecord({
								organizationId: input.organizationId,
								actorType: 'user',
								actorId: authorization.user.id,
								eventType: 'source.updated',
								subjectType: 'source',
								subjectId: input.sourceId,
								data: { source: { before: eventSnapshot(before), after: eventSnapshot(after) } },
								occurredAt: now
							})
						]
					: []),
				...(noteChanged
					? [
							createOrganizationEventRecord({
								organizationId: input.organizationId,
								actorType: 'user',
								actorId: authorization.user.id,
								eventType: 'source.note.updated',
								subjectType: 'source',
								subjectId: input.sourceId,
								data: { sourceNote: { before: before.note, after: note } },
								occurredAt: now
							})
						]
					: [])
			]);
		});
		return (await loadSource(database, input.organizationId, input.sourceId))!;
	},

	async setStatus(input: {
		organizationId: string;
		sourceId: string;
		status: 'active' | 'disabled';
		expectedUpdatedAt: Date;
	}) {
		await authorization.require(input.organizationId, { source: ['edit'] });
		const before = await loadSource(database, input.organizationId, input.sourceId);
		if (!before) throw new OrganizationSourceError(404, 'not-found');
		if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
			throw new OrganizationSourceError(409, 'stale');
		}
		if (before.status === input.status) return before;
		const now = new Date();
		await database.transaction(async (transaction) => {
			const [updated] = await transaction
				.update(organizationSources)
				.set({ status: input.status, updatedAt: now })
				.where(
					and(
						eq(organizationSources.organizationId, input.organizationId),
						eq(organizationSources.id, input.sourceId),
						eq(organizationSources.updatedAt, input.expectedUpdatedAt)
					)
				)
				.returning({ id: organizationSources.id });
			if (!updated) throw new OrganizationSourceError(409, 'stale');
			const event =
				input.status === 'active'
					? createOrganizationEventRecord({
							organizationId: input.organizationId,
							actorType: 'user',
							actorId: authorization.user.id,
							eventType: 'source.enabled',
							subjectType: 'source',
							subjectId: input.sourceId,
							data: { source: { statusBefore: 'disabled', statusAfter: 'active' } },
							occurredAt: now
						})
					: createOrganizationEventRecord({
							organizationId: input.organizationId,
							actorType: 'user',
							actorId: authorization.user.id,
							eventType: 'source.disabled',
							subjectType: 'source',
							subjectId: input.sourceId,
							data: { source: { statusBefore: 'active', statusAfter: 'disabled' } },
							occurredAt: now
						});
			await transaction.insert(organizationEvents).values(event);
		});
		return (await loadSource(database, input.organizationId, input.sourceId))!;
	}
});

const arraysEqual = (left: string[], right: string[]) =>
	left.length === right.length && left.every((value, index) => value === right[index]);

/** Participant-safe source lookup. Source parameters are attribution hints, never authorization. */
export const createParticipantSourceResolver = (database: OrganizationDb) => ({
	async resolveActive(organizationId: string, rawSlug: string | null | undefined) {
		const slug = rawSlug?.trim();
		if (!slug) return null;
		const [source] = await database
			.select({ id: organizationSources.id, slug: organizationSources.slug })
			.from(organizationSources)
			.where(
				and(
					eq(organizationSources.organizationId, organizationId),
					eq(organizationSources.slug, slug),
					eq(organizationSources.status, 'active')
				)
			)
			.limit(1);
		return source ?? null;
	}
});
