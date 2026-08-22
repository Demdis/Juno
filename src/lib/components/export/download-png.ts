import { resolveExportFilename } from './filename';

function exportScale(): number {
	return Math.max(3, Math.round(window.devicePixelRatio || 1) * 2);
}

function nextPaint(): Promise<void> {
	return new Promise((resolve) => {
		requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
	});
}

function createScaledCaptureHost(element: HTMLElement, scale: number): HTMLElement {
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
	clone.style.width = `${width}px`;
	clone.style.height = `${height}px`;
	clone.style.maxWidth = 'none';
	clone.style.transform = `scale(${scale})`;
	clone.style.transformOrigin = 'top left';
	host.appendChild(clone);
	return host;
}

export async function downloadElementPng(
	element: HTMLElement,
	getFilename?: () => string
): Promise<string> {
	const filename = resolveExportFilename(getFilename);
	const scale = exportScale();
	const host = createScaledCaptureHost(element, scale);
	document.body.appendChild(host);

	try {
		await document.fonts?.ready;
		await nextPaint();
		const { snapdom } = await import('@zumer/snapdom');
		await snapdom.download(host, {
			format: 'png',
			filename: filename.replace(/\.png$/i, ''),
			scale: 1,
			dpr: 1,
			embedFonts: true,
			reconcile: true,
			compress: false,
			outerShadows: true
		});
	} finally {
		host.remove();
	}

	return filename;
}
