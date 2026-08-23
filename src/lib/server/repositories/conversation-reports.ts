import type { OrganizationDb } from '$lib/server/db/organization/client';
import {
	conversationReports,
	conversations,
	conversationSurfaceContent,
	organizationEvents,
	type ConversationReportVisibility
} from '$lib/server/db/organization/schema';
import { createOrganizationEventRecord } from '$lib/server/organization-events';
import type { OrganizationAuthorization } from '$lib/server/organization-authorization';
import { and, desc, eq, isNull } from 'drizzle-orm';

export type ConversationReport = {
	id: string;
	organizationId: string;
	conversationId: string;
	locator: string;
	visibility: ConversationReportVisibility;
	internalNote: string | null;
	configuration: Record<string, unknown>;
	configurationSchemaVersion: number;
	createdAt: Date;
	updatedAt: Date;
};

export type ConversationReportErrorCode = 'note-too-long' | 'not-found' | 'stale';

export class ConversationReportError extends Error {
	constructor(
		readonly status: 400 | 404 | 409,
		readonly code: ConversationReportErrorCode
	) {
		super(code);
	}
}

const internalNoteMaxLength = 500;

const normalizeInternalNote = (value: string | null | undefined) => {
	const note = value?.trim() || null;
	if (note && Array.from(note).length > internalNoteMaxLength) {
		throw new ConversationReportError(400, 'note-too-long');
	}
	return note;
};

const activeReportWhere = (organizationId: string, conversationId: string, reportId: string) =>
	and(
		eq(conversationReports.organizationId, organizationId),
		eq(conversationReports.conversationId, conversationId),
		eq(conversationReports.id, reportId),
		isNull(conversationReports.deletedAt)
	);

const loadReport = async (
	database: OrganizationDb,
	organizationId: string,
	conversationId: string,
	reportId: string
): Promise<ConversationReport | undefined> => {
	const [report] = await database
		.select({
			id: conversationReports.id,
			organizationId: conversationReports.organizationId,
			conversationId: conversationReports.conversationId,
			locator: conversationReports.locator,
			visibility: conversationReports.visibility,
			internalNote: conversationReports.internalNote,
			configuration: conversationReports.configuration,
			configurationSchemaVersion: conversationReports.configurationSchemaVersion,
			createdAt: conversationReports.createdAt,
			updatedAt: conversationReports.updatedAt
		})
		.from(conversationReports)
		.where(activeReportWhere(organizationId, conversationId, reportId))
		.limit(1);
	return report;
};

const isUniqueViolation = (cause: unknown): boolean => {
	if (!cause || typeof cause !== 'object') return false;
	if ('code' in cause && cause.code === '23505') return true;
	return 'cause' in cause && isUniqueViolation(cause.cause);
};

export const createConversationReportsRepository = (
	database: OrganizationDb,
	authorization: OrganizationAuthorization
) => ({
	async listReports(organizationId: string, conversationId: string): Promise<ConversationReport[]> {
		await authorization.requireConversationPermission(organizationId, conversationId, {
			report: ['read']
		});
		return database
			.select({
				id: conversationReports.id,
				organizationId: conversationReports.organizationId,
				conversationId: conversationReports.conversationId,
				locator: conversationReports.locator,
				visibility: conversationReports.visibility,
				internalNote: conversationReports.internalNote,
				configuration: conversationReports.configuration,
				configurationSchemaVersion: conversationReports.configurationSchemaVersion,
				createdAt: conversationReports.createdAt,
				updatedAt: conversationReports.updatedAt
			})
			.from(conversationReports)
			.where(
				and(
					eq(conversationReports.organizationId, organizationId),
					eq(conversationReports.conversationId, conversationId),
					isNull(conversationReports.deletedAt)
				)
			)
			.orderBy(desc(conversationReports.createdAt), desc(conversationReports.id));
	},

	async createReport(input: {
		organizationId: string;
		conversationId: string;
		visibility?: ConversationReportVisibility;
		internalNote?: string | null;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			report: ['edit']
		});
		const internalNote = normalizeInternalNote(input.internalNote);
		const visibility = input.visibility ?? 'public';
		for (let attempt = 0; attempt < 3; attempt += 1) {
			const id = crypto.randomUUID();
			const locator = crypto.randomUUID();
			const occurredAt = new Date();
			try {
				await database.transaction(async (transaction) => {
					await transaction.insert(conversationReports).values({
						id,
						organizationId: input.organizationId,
						conversationId: input.conversationId,
						locator,
						visibility,
						internalNote,
						configuration: {},
						configurationSchemaVersion: 1,
						createdByUserId: authorization.user.id,
						updatedByUserId: authorization.user.id,
						createdAt: occurredAt,
						updatedAt: occurredAt
					});
					await transaction.insert(organizationEvents).values(
						createOrganizationEventRecord({
							organizationId: input.organizationId,
							conversationId: input.conversationId,
							actorType: 'user',
							actorId: authorization.user.id,
							eventType: 'conversation.report.created',
							subjectType: 'report',
							subjectId: id,
							data: {
								report: {
									visibility,
									hasInternalNote: internalNote !== null,
									configurationSchemaVersion: 1
								}
							},
							occurredAt
						})
					);
				});
				return (await loadReport(database, input.organizationId, input.conversationId, id))!;
			} catch (cause) {
				if (!isUniqueViolation(cause)) throw cause;
			}
		}
		throw new Error('Unable to allocate a unique report locator.');
	},

	async setReportVisibility(input: {
		organizationId: string;
		conversationId: string;
		reportId: string;
		visibility: ConversationReportVisibility;
		expectedUpdatedAt: Date;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			report: ['edit']
		});
		const before = await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		);
		if (!before) throw new ConversationReportError(404, 'not-found');
		if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
			throw new ConversationReportError(409, 'stale');
		}
		if (before.visibility === input.visibility) return before;
		const now = new Date();
		await database.transaction(async (transaction) => {
			const [updated] = await transaction
				.update(conversationReports)
				.set({
					visibility: input.visibility,
					updatedByUserId: authorization.user.id,
					updatedAt: now
				})
				.where(
					and(
						activeReportWhere(input.organizationId, input.conversationId, input.reportId),
						eq(conversationReports.updatedAt, input.expectedUpdatedAt)
					)
				)
				.returning({ id: conversationReports.id });
			if (!updated) throw new ConversationReportError(409, 'stale');
			await transaction.insert(organizationEvents).values(
				createOrganizationEventRecord({
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'user',
					actorId: authorization.user.id,
					eventType: 'conversation.report.visibility-updated',
					subjectType: 'report',
					subjectId: input.reportId,
					data: {
						report: {
							visibilityBefore: before.visibility,
							visibilityAfter: input.visibility
						}
					},
					occurredAt: now
				})
			);
		});
		return (await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		))!;
	},

	async updateReportNote(input: {
		organizationId: string;
		conversationId: string;
		reportId: string;
		internalNote?: string | null;
		expectedUpdatedAt: Date;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			report: ['edit']
		});
		const before = await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		);
		if (!before) throw new ConversationReportError(404, 'not-found');
		if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
			throw new ConversationReportError(409, 'stale');
		}
		const internalNote = normalizeInternalNote(input.internalNote);
		if (before.internalNote === internalNote) return before;
		const now = new Date();
		await database.transaction(async (transaction) => {
			const [updated] = await transaction
				.update(conversationReports)
				.set({
					internalNote,
					updatedByUserId: authorization.user.id,
					updatedAt: now
				})
				.where(
					and(
						activeReportWhere(input.organizationId, input.conversationId, input.reportId),
						eq(conversationReports.updatedAt, input.expectedUpdatedAt)
					)
				)
				.returning({ id: conversationReports.id });
			if (!updated) throw new ConversationReportError(409, 'stale');
			await transaction.insert(organizationEvents).values(
				createOrganizationEventRecord({
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'user',
					actorId: authorization.user.id,
					eventType: 'conversation.report.note-updated',
					subjectType: 'report',
					subjectId: input.reportId,
					data: {
						report: {
							hadInternalNote: before.internalNote !== null,
							hasInternalNote: internalNote !== null
						}
					},
					occurredAt: now
				})
			);
		});
		return (await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		))!;
	},

	async deleteReport(input: {
		organizationId: string;
		conversationId: string;
		reportId: string;
		expectedUpdatedAt: Date;
	}) {
		await authorization.requireConversationPermission(input.organizationId, input.conversationId, {
			report: ['edit']
		});
		const before = await loadReport(
			database,
			input.organizationId,
			input.conversationId,
			input.reportId
		);
		if (!before) throw new ConversationReportError(404, 'not-found');
		if (before.updatedAt.getTime() !== input.expectedUpdatedAt.getTime()) {
			throw new ConversationReportError(409, 'stale');
		}
		const now = new Date();
		await database.transaction(async (transaction) => {
			const [updated] = await transaction
				.update(conversationReports)
				.set({
					deletedAt: now,
					deletedByUserId: authorization.user.id,
					updatedByUserId: authorization.user.id,
					updatedAt: now
				})
				.where(
					and(
						activeReportWhere(input.organizationId, input.conversationId, input.reportId),
						eq(conversationReports.updatedAt, input.expectedUpdatedAt)
					)
				)
				.returning({ id: conversationReports.id });
			if (!updated) throw new ConversationReportError(409, 'stale');
			await transaction.insert(organizationEvents).values(
				createOrganizationEventRecord({
					organizationId: input.organizationId,
					conversationId: input.conversationId,
					actorType: 'user',
					actorId: authorization.user.id,
					eventType: 'conversation.report.deleted',
					subjectType: 'report',
					subjectId: input.reportId,
					data: {
						report: {
							visibility: before.visibility,
							hadInternalNote: before.internalNote !== null
						}
					},
					occurredAt: now
				})
			);
		});
	},

	async resolveForViewing(organizationId: string, conversationSlug: string, locator: string) {
		const [resolved] = await database
			.select({
				reportId: conversationReports.id,
				conversationId: conversations.id,
				visibility: conversationReports.visibility,
				title: conversations.title,
				defaultLanguage: conversations.defaultLanguage,
				additionalLanguages: conversations.additionalLanguages
			})
			.from(conversationReports)
			.innerJoin(
				conversations,
				and(
					eq(conversations.organizationId, conversationReports.organizationId),
					eq(conversations.id, conversationReports.conversationId)
				)
			)
			.where(
				and(
					eq(conversationReports.organizationId, organizationId),
					eq(conversations.slug, conversationSlug),
					eq(conversationReports.locator, locator),
					isNull(conversationReports.deletedAt)
				)
			)
			.limit(1);
		if (!resolved) return null;

		const contentRows = await database
			.select({
				language: conversationSurfaceContent.language,
				headerMarkdown: conversationSurfaceContent.headerMarkdown,
				footerMarkdown: conversationSurfaceContent.footerMarkdown
			})
			.from(conversationSurfaceContent)
			.where(
				and(
					eq(conversationSurfaceContent.organizationId, organizationId),
					eq(conversationSurfaceContent.conversationId, resolved.conversationId),
					eq(conversationSurfaceContent.surface, 'report')
				)
			);
		return {
			...resolved,
			reportContent: Object.fromEntries(
				contentRows.map(({ language, headerMarkdown, footerMarkdown }) => [
					language,
					{ headerMarkdown, footerMarkdown }
				])
			)
		};
	}
});
