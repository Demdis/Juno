import { controlDbFromEnv } from '$lib/server/db/env';
import { detectRasterImageContentType } from '$lib/server/image-content-type';
import {
	createPlatformFeedbackRepository,
	feedbackScreenshotObjectKey
} from '$lib/server/repositories/platform-feedback';
import {
	createFeedbackInputSchema,
	FEEDBACK_MAX_SCREENSHOTS,
	FEEDBACK_SCREENSHOT_MAX_BYTES
} from '$lib/feedback/schemas';
import type { PlatformFeedbackScreenshot } from '$lib/feedback/types';
import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

const MAX_REQUEST_BYTES = FEEDBACK_MAX_SCREENSHOTS * FEEDBACK_SCREENSHOT_MAX_BYTES + 128 * 1024;

const parseJson = (value: FormDataEntryValue | null) => {
	if (typeof value !== 'string' || value.length > 65536) return undefined;
	try {
		return JSON.parse(value) as unknown;
	} catch {
		return undefined;
	}
};

/** Multipart upload: any signed-in, non-anonymous account may submit testing feedback. */
export const POST: RequestHandler = async (event) => {
	const currentUser = event.locals.user;
	if (!currentUser || currentUser.isAnonymous) error(403, 'A signed-in account is required.');
	if (!event.platform) error(503, 'Storage is unavailable.');

	const declaredLength = Number(event.request.headers.get('content-length') ?? 0);
	if (declaredLength > MAX_REQUEST_BYTES) error(413, 'Feedback is too large.');
	let formData: FormData;
	try {
		formData = await event.request.formData();
	} catch {
		error(400, 'Invalid feedback.');
	}

	const parsed = createFeedbackInputSchema.safeParse({
		path: formData.get('path'),
		body: formData.get('body'),
		context: parseJson(formData.get('context')) ?? null
	});
	if (!parsed.success) error(400, 'Invalid feedback.');

	const files = formData.getAll('screenshot');
	if (files.length > FEEDBACK_MAX_SCREENSHOTS) error(400, 'Too many screenshots.');
	const id = crypto.randomUUID();
	const uploads: Array<PlatformFeedbackScreenshot & { bytes: Uint8Array }> = [];
	for (const file of files) {
		if (!(file instanceof File) || file.size === 0) error(400, 'Invalid screenshot.');
		if (file.size > FEEDBACK_SCREENSHOT_MAX_BYTES) error(413, 'Screenshot is too large.');
		const bytes = new Uint8Array(await file.arrayBuffer());
		// Trust the bytes, not the browser-declared type.
		const contentType = detectRasterImageContentType(bytes);
		if (!contentType) error(400, 'Invalid screenshot.');
		uploads.push({ id: crypto.randomUUID(), contentType, byteSize: bytes.byteLength, bytes });
	}

	const assets = event.platform.env.ORGANIZATION_ASSETS;
	const keys = uploads.map((upload) => feedbackScreenshotObjectKey(id, upload.id));
	try {
		await Promise.all(
			uploads.map((upload, index) =>
				assets.put(keys[index], upload.bytes, { httpMetadata: { contentType: upload.contentType } })
			)
		);
		await createPlatformFeedbackRepository(controlDbFromEnv(event.platform.env)).create({
			id,
			userId: currentUser.id,
			...parsed.data,
			screenshots: uploads.map(({ id, contentType, byteSize }) => ({ id, contentType, byteSize }))
		});
	} catch (cause) {
		await Promise.allSettled(keys.map((key) => assets.delete(key)));
		throw cause;
	}

	event.locals.log.set({
		outcome: { action: 'platform_feedback_submitted', feedbackId: id, screenshots: uploads.length }
	});
	return json({ id }, { status: 201 });
};
