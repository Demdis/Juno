const unsafeFilenameCharacters = /[/\\?%*:|"<>]/g;

export function formatExportTimestamp(now: Date): string {
	const pad = (value: number) => String(value).padStart(2, '0');
	return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

export function sanitizeExportFilenameStem(value: string): string {
	return value
		.trim()
		.replace(/\.png$/i, '')
		.replace(unsafeFilenameCharacters, '-')
		.replace(/\s+/g, '-')
		.replace(/-+/g, '-')
		.replace(/^-|-$/g, '');
}

export function resolveExportFilename(getFilename?: () => string, now = new Date()): string {
	const fallback = `export-${formatExportTimestamp(now)}.png`;
	if (!getFilename) return fallback;

	let raw: string;
	try {
		raw = getFilename();
	} catch {
		return fallback;
	}

	const stem = sanitizeExportFilenameStem(raw);
	return stem ? `${stem}.png` : fallback;
}
