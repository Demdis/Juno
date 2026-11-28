import { resolveExportFilename } from './filename';

function exportScale(): number {
	return Math.max(3, Math.round(window.devicePixelRatio || 1) * 2);
}

function nextPaint(): Promise<void> {
	return new Promise((resolve) => {
		// Browsers pause animation frames for hidden or occluded pages; never wait on them forever.
		const fallback = setTimeout(resolve, 100);
		requestAnimationFrame(() =>
			requestAnimationFrame(() => {
				clearTimeout(fallback);
				resolve();
			})
		);
	});
}

/** Lays out the capture copy first, then waits for any font faces it newly needs. */
async function settleFonts(): Promise<void> {
	await nextPaint();
	await document.fonts?.ready;
	await nextPaint();
}

function createScaledCaptureHost(
	element: HTMLElement,
	scale: number,
	omitSelector?: string
): HTMLElement {
	const width = Math.max(1, Math.round(element.getBoundingClientRect().width));
	const height = Math.max(1, Math.round(element.getBoundingClientRect().height));
	const host = document.createElement('div');
	host.dataset.slot = 'export-capture-host';
	host.style.cssText = [
		'position:fixed',
		'left:-10000px',
		'top:0',
		`width:${width * scale}px`,
		`height:${height * scale}px`,
		'overflow:hidden',
		'pointer-events:none',
		'z-index:-1'
	].join(';');

	const clone = element.cloneNode(true) as HTMLElement;
	if (omitSelector) for (const node of clone.querySelectorAll(omitSelector)) node.remove();
	clone.style.width = `${width}px`;
	clone.style.height = `${height}px`;
	clone.style.maxWidth = 'none';
	clone.style.transform = `scale(${scale})`;
	clone.style.transformOrigin = 'top left';
	host.appendChild(clone);
	return host;
}

const captureOptions = {
	scale: 1,
	dpr: 1,
	embedFonts: true,
	reconcile: true,
	compress: false,
	outerShadows: true
} as const;

/**
 * Prepares a reusable capture of `host` and draws it once. Chromium can rasterize the first draw
 * of a fresh SVG snapshot before its embedded font faces are decoded, silently dropping text
 * (seen with latin-ext subsets, e.g. Slovak chart labels); later draws of the same snapshot are
 * complete, so the warm-up draw is discarded.
 */
async function warmCapture(host: HTMLElement) {
	await settleFonts();
	const { snapdom } = await import('@zumer/snapdom');
	const capture = await snapdom(host, captureOptions);
	await capture.toBlob({ type: 'png' });
	return capture;
}

export async function downloadElementPng(
	element: HTMLElement,
	getFilename?: () => string
): Promise<string> {
	const filename = resolveExportFilename(getFilename);
	const host = createScaledCaptureHost(element, exportScale());
	document.body.appendChild(host);
	try {
		const capture = await warmCapture(host);
		await capture.download({ format: 'png', filename: filename.replace(/\.png$/i, '') });
	} finally {
		host.remove();
	}
	return filename;
}

/**
 * Captures an element as a PNG blob without downloading it (used for multi-chart bundles).
 * `omitSelector` removes matching descendants from the capture copy, e.g. the hidden back face of
 * flip cards, which the renderer would otherwise paint mirrored on top of the front face.
 */
export async function captureElementPngBlob(
	element: HTMLElement,
	options: { scale?: number; omitSelector?: string } = {}
): Promise<Blob> {
	const host = createScaledCaptureHost(element, options.scale ?? 2, options.omitSelector);
	document.body.appendChild(host);
	try {
		const capture = await warmCapture(host);
		return await capture.toBlob({ type: 'png' });
	} finally {
		host.remove();
	}
}
