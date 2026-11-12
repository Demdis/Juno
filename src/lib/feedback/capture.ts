import { FEEDBACK_SCREENSHOT_MAX_BYTES } from './schemas';

/**
 * Permission-free snapshot of what the user currently sees on this page, never another tab or
 * the desktop. The feedback overlay itself is excluded; the pointed-at spot is marked in red.
 */
export async function captureFeedbackScreenshot(point: { x: number; y: number } | null) {
	const { snapdom } = await import('@zumer/snapdom');
	const width = window.innerWidth;
	const height = window.innerHeight;
	const scale = Math.min(1, 2048 / Math.max(width, height));
	const capture = await snapdom(document.body, {
		clip: 'viewport',
		exclude: ['[data-feedback-overlay]'],
		excludeMode: 'hide',
		embedFonts: true,
		dpr: 1,
		scale,
		backgroundColor: getComputedStyle(document.body).backgroundColor || '#ffffff'
	});
	const canvas = await capture.toCanvas();
	const drawing = canvas.getContext('2d');
	if (drawing && point) {
		drawing.save();
		drawing.scale(canvas.width / width, canvas.height / height);
		drawing.beginPath();
		drawing.arc(point.x, point.y, 9, 0, Math.PI * 2);
		drawing.fillStyle = 'rgba(239, 68, 68, 0.9)';
		drawing.fill();
		drawing.strokeStyle = '#ffffff';
		drawing.lineWidth = 3;
		drawing.stroke();
		drawing.restore();
	}
	const blob = await new Promise<Blob | null>((resolve) =>
		canvas.toBlob(resolve, 'image/jpeg', 0.85)
	);
	if (!blob || blob.size > FEEDBACK_SCREENSHOT_MAX_BYTES) throw new Error('Screenshot unavailable');
	return new File([blob], 'screenshot.jpg', { type: 'image/jpeg' });
}

/** A short, stable-enough CSS path and readable label for the element the user pointed at. */
export function describeFeedbackTarget(element: Element) {
	const parts: string[] = [];
	let current: Element | null = element;
	while (current && current !== document.body && parts.length < 6) {
		const tag = current.tagName.toLowerCase();
		if (current.id && !/\d{3,}/.test(current.id)) {
			parts.unshift(`${tag}#${CSS.escape(current.id)}`);
			break;
		}
		const slot = current.getAttribute('data-slot');
		parts.unshift(slot ? `${tag}[data-slot="${slot}"]` : tag);
		current = current.parentElement;
	}
	const label = (
		element.getAttribute('aria-label') ??
		(element instanceof HTMLElement ? element.innerText : element.textContent) ??
		''
	)
		.replace(/\s+/g, ' ')
		.trim()
		.slice(0, 160);
	return { selector: parts.join(' > ').slice(0, 1000), label };
}
