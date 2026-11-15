import { z } from 'zod';

export const FEEDBACK_BODY_MAX_LENGTH = 4000;
export const FEEDBACK_SCREENSHOT_MAX_BYTES = 4 * 1024 * 1024;
export const FEEDBACK_MAX_SCREENSHOTS = 1;

export const feedbackPathSchema = z
	.string()
	.min(1)
	.max(2000)
	.refine(
		(path) =>
			path.startsWith('/') &&
			!path.startsWith('//') &&
			!/[?#\\]/.test(path) &&
			![...path].some((character) => {
				const code = character.charCodeAt(0);
				return code < 32 || (code >= 127 && code <= 159);
			}),
		'Expected a pathname without query, fragment, backslash, or control characters'
	);

const coordinate = z.number().finite().min(-1e7).max(1e7);

export const feedbackContextSchema = z.strictObject({
	capturedAt: z.string().max(40).datetime({ offset: true }),
	viewport: z.strictObject({
		width: z.number().finite().min(1).max(100000),
		height: z.number().finite().min(1).max(100000),
		dpr: z.number().finite().min(0.1).max(16)
	}),
	scroll: z.strictObject({ x: coordinate, y: coordinate }),
	userAgent: z.string().max(500),
	locale: z.string().max(35),
	target: z
		.strictObject({
			selector: z.string().max(1000),
			label: z.string().max(160),
			x: coordinate,
			y: coordinate
		})
		.nullable()
});

export const createFeedbackInputSchema = z.object({
	path: feedbackPathSchema,
	body: z.string().trim().min(1).max(FEEDBACK_BODY_MAX_LENGTH),
	context: feedbackContextSchema.nullable()
});

export const feedbackCommentBodySchema = z.string().trim().min(1).max(FEEDBACK_BODY_MAX_LENGTH);
