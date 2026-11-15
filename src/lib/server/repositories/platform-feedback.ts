import type { ControlDb } from '$lib/server/db/control/client';
import { platformFeedback, user } from '$lib/server/db/control/schema';
import type { PlatformFeedbackContext, PlatformFeedbackScreenshot } from '$lib/feedback/types';
import { and, count, desc, eq } from 'drizzle-orm';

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
	createdAt: platformFeedback.createdAt,
	resolvedAt: platformFeedback.resolvedAt
};

/**
 * Callers authorize first: submitters reach only `create` and `findReadableScreenshots` with
 * their own user ID; the platform-admin surface reaches `list`, `get` and `setResolved`.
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

	async list({ limit, offset }: { limit: number; offset: number }) {
		const [rows, [total]] = await Promise.all([
			database
				.select({
					...feedbackFields,
					authorName: user.name,
					authorEmail: user.email
				})
				.from(platformFeedback)
				.leftJoin(user, eq(user.id, platformFeedback.userId))
				.orderBy(desc(platformFeedback.createdAt), desc(platformFeedback.id))
				.limit(limit)
				.offset(offset),
			database.select({ count: count() }).from(platformFeedback)
		]);
		return { rows, total: total.count };
	},

	/** Marks feedback done by `resolvedByUserId`, or reopens it with `null`. False when missing. */
	async setResolved(feedbackId: string, resolvedByUserId: string | null) {
		const rows = await database
			.update(platformFeedback)
			.set(
				resolvedByUserId
					? { resolvedAt: new Date(), resolvedByUserId }
					: { resolvedAt: null, resolvedByUserId: null }
			)
			.where(eq(platformFeedback.id, feedbackId))
			.returning({ id: platformFeedback.id });
		return rows.length > 0;
	},

	async get(feedbackId: string) {
		const [row] = await database
			.select({
				...feedbackFields,
				context: platformFeedback.context,
				authorName: user.name,
				authorEmail: user.email
			})
			.from(platformFeedback)
			.leftJoin(user, eq(user.id, platformFeedback.userId))
			.where(eq(platformFeedback.id, feedbackId))
			.limit(1);
		return row ?? null;
	}
});
