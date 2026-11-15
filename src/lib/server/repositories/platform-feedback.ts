import type { ControlDb } from '$lib/server/db/control/client';
import {
	controlAuditEvents,
	platformFeedback,
	platformFeedbackComments,
	user
} from '$lib/server/db/control/schema';
import type {
	PlatformFeedbackContext,
	PlatformFeedbackScreenshot,
	PlatformFeedbackStatus
} from '$lib/feedback/types';
import { and, asc, count, desc, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';

const statusUpdater = alias(user, 'status_updater');

export const feedbackScreenshotObjectKey = (feedbackId: string, screenshotId: string) =>
	`platform-feedback/${feedbackId}/${screenshotId}`;

export const feedbackScreenshotPath = (feedbackId: string, screenshotId: string) =>
	`/api/feedback/${feedbackId}/screenshots/${screenshotId}`;

const feedbackFields = {
	id: platformFeedback.id,
	userId: platformFeedback.userId,
	path: platformFeedback.path,
	body: platformFeedback.body,
	screenshots: platformFeedback.screenshots,
	status: platformFeedback.status,
	createdAt: platformFeedback.createdAt
};

/**
 * Callers authorize first: submitters reach only `create` and `findReadableScreenshots` with
 * their own user ID; only the platform-admin surface reaches the triage reads, status and comments.
 */
export const createPlatformFeedbackRepository = (database: ControlDb) => ({
	async create(values: {
		id: string;
		userId: string;
		path: string;
		body: string;
		context: PlatformFeedbackContext | null;
		screenshots: PlatformFeedbackScreenshot[];
	}) {
		await database.insert(platformFeedback).values(values);
	},

	/** The screenshot list of a feedback row the viewer submitted, or any row for an admin. */
	async findReadableScreenshots(feedbackId: string, viewer: { id: string; isAdmin: boolean }) {
		const [row] = await database
			.select({ screenshots: platformFeedback.screenshots })
			.from(platformFeedback)
			.where(
				and(
					eq(platformFeedback.id, feedbackId),
					viewer.isAdmin ? undefined : eq(platformFeedback.userId, viewer.id)
				)
			)
			.limit(1);
		return row?.screenshots ?? null;
	},

	async list({
		limit,
		offset,
		status
	}: {
		limit: number;
		offset: number;
		status?: PlatformFeedbackStatus;
	}) {
		const where = status ? eq(platformFeedback.status, status) : undefined;
		const [rows, [total]] = await Promise.all([
			database
				.select({
					...feedbackFields,
					authorName: user.name,
					authorEmail: user.email
				})
				.from(platformFeedback)
				.leftJoin(user, eq(user.id, platformFeedback.userId))
				.where(where)
				.orderBy(desc(platformFeedback.createdAt), desc(platformFeedback.id))
				.limit(limit)
				.offset(offset),
			database.select({ count: count() }).from(platformFeedback).where(where)
		]);
		return { rows, total: total.count };
	},

	async get(feedbackId: string) {
		const [row] = await database
			.select({
				...feedbackFields,
				context: platformFeedback.context,
				authorName: user.name,
				authorEmail: user.email,
				statusUpdatedAt: platformFeedback.statusUpdatedAt,
				statusUpdatedByName: statusUpdater.name
			})
			.from(platformFeedback)
			.leftJoin(user, eq(user.id, platformFeedback.userId))
			.leftJoin(statusUpdater, eq(statusUpdater.id, platformFeedback.statusUpdatedByUserId))
			.where(eq(platformFeedback.id, feedbackId))
			.limit(1);
		return row ?? null;
	},

	/** Platform-admin triage. Records who changed the status in the control audit log. */
	async setStatus(feedbackId: string, status: PlatformFeedbackStatus, actorUserId: string) {
		return database.transaction(async (tx) => {
			const [row] = await tx
				.update(platformFeedback)
				.set({ status, statusUpdatedAt: new Date(), statusUpdatedByUserId: actorUserId })
				.where(eq(platformFeedback.id, feedbackId))
				.returning({ id: platformFeedback.id, status: platformFeedback.status });
			if (!row) return null;
			await tx.insert(controlAuditEvents).values({
				id: crypto.randomUUID(),
				actorUserId,
				action: 'platform.feedback.status_changed',
				targetType: 'platformFeedback',
				targetId: feedbackId,
				metadata: { status }
			});
			return row;
		});
	},

	listComments(feedbackId: string) {
		return database
			.select({
				id: platformFeedbackComments.id,
				authorUserId: platformFeedbackComments.authorUserId,
				authorName: user.name,
				body: platformFeedbackComments.body,
				createdAt: platformFeedbackComments.createdAt
			})
			.from(platformFeedbackComments)
			.leftJoin(user, eq(user.id, platformFeedbackComments.authorUserId))
			.where(eq(platformFeedbackComments.feedbackId, feedbackId))
			.orderBy(asc(platformFeedbackComments.createdAt), asc(platformFeedbackComments.id));
	},

	/** Returns null when the feedback no longer exists. */
	async addComment(feedbackId: string, body: string, actorUserId: string) {
		return database.transaction(async (tx) => {
			// Lock the parent so a concurrent deletion cannot orphan the comment.
			const [parent] = await tx
				.select({ id: platformFeedback.id })
				.from(platformFeedback)
				.where(eq(platformFeedback.id, feedbackId))
				.for('update');
			if (!parent) return null;
			const [comment] = await tx
				.insert(platformFeedbackComments)
				.values({ id: crypto.randomUUID(), feedbackId, authorUserId: actorUserId, body })
				.returning({
					id: platformFeedbackComments.id,
					body: platformFeedbackComments.body,
					createdAt: platformFeedbackComments.createdAt
				});
			await tx.insert(controlAuditEvents).values({
				id: crypto.randomUUID(),
				actorUserId,
				action: 'platform.feedback.comment_added',
				targetType: 'platformFeedback',
				targetId: feedbackId,
				metadata: { commentId: comment.id }
			});
			return comment;
		});
	},

	/** Any platform administrator may delete any comment; the audit event keeps the removed text. */
	async deleteComment(feedbackId: string, commentId: string, actorUserId: string) {
		return database.transaction(async (tx) => {
			const [removed] = await tx
				.delete(platformFeedbackComments)
				.where(
					and(
						eq(platformFeedbackComments.id, commentId),
						eq(platformFeedbackComments.feedbackId, feedbackId)
					)
				)
				.returning({
					id: platformFeedbackComments.id,
					authorUserId: platformFeedbackComments.authorUserId,
					body: platformFeedbackComments.body
				});
			if (!removed) return false;
			await tx.insert(controlAuditEvents).values({
				id: crypto.randomUUID(),
				actorUserId,
				action: 'platform.feedback.comment_deleted',
				targetType: 'platformFeedback',
				targetId: feedbackId,
				metadata: { commentId, authorUserId: removed.authorUserId, body: removed.body }
			});
			return true;
		});
	}
});
