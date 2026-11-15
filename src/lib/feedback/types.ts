/** Client-reported diagnostics captured with a submission. Never an authorization source. */
export interface PlatformFeedbackContext {
	capturedAt: string;
	viewport: { width: number; height: number; dpr: number };
	scroll: { x: number; y: number };
	userAgent: string;
	locale: string;
	/** The element the user pointed at, in viewport coordinates when captured. */
	target: { selector: string; label: string; x: number; y: number } | null;
}

export interface PlatformFeedbackScreenshot {
	id: string;
	contentType: 'image/jpeg' | 'image/png' | 'image/webp';
	byteSize: number;
}

export const PLATFORM_FEEDBACK_STATUSES = ['open', 'done', 'rejected'] as const;
export type PlatformFeedbackStatus = (typeof PLATFORM_FEEDBACK_STATUSES)[number];
