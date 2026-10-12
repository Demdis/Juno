/**
 * Minimal ZIP archive writer for browser downloads. Entries are stored without compression: the
 * bundles it builds are mostly PNG images, which are already compressed, so a dependency-free
 * "store" archive is both small enough and readable by every unzip tool.
 */

export type ZipEntry = { path: string; data: Uint8Array | string };

const CRC_TABLE = (() => {
	const table = new Uint32Array(256);
	for (let index = 0; index < 256; index++) {
		let value = index;
		for (let bit = 0; bit < 8; bit++) value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
		table[index] = value >>> 0;
	}
	return table;
})();

export function crc32(bytes: Uint8Array): number {
	let crc = 0xffffffff;
	for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
	return (crc ^ 0xffffffff) >>> 0;
}

const dosDateTime = (date: Date) => ({
	time: (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2),
	date:
		((Math.max(date.getFullYear(), 1980) - 1980) << 9) |
		((date.getMonth() + 1) << 5) |
		date.getDate()
});

/** Builds a ZIP archive. Paths use forward slashes and must be unique. */
export function createZip(
	entries: readonly ZipEntry[],
	modifiedAt = new Date()
): Uint8Array<ArrayBuffer> {
	const encoder = new TextEncoder();
	const { time, date } = dosDateTime(modifiedAt);
	const seen = new Set<string>();
	const locals: Uint8Array[] = [];
	const centrals: Uint8Array[] = [];
	let offset = 0;

	for (const entry of entries) {
		const path = entry.path.replace(/^\/+/, '');
		if (!path || seen.has(path)) throw new Error(`Invalid or duplicate ZIP path: ${entry.path}`);
		seen.add(path);
		const name = encoder.encode(path);
		const data = typeof entry.data === 'string' ? encoder.encode(entry.data) : entry.data;
		const crc = crc32(data);

		const local = new Uint8Array(30 + name.length + data.length);
		const localView = new DataView(local.buffer);
		localView.setUint32(0, 0x04034b50, true);
		localView.setUint16(4, 20, true); // version needed
		localView.setUint16(6, 0x0800, true); // UTF-8 file names
		localView.setUint16(8, 0, true); // stored
		localView.setUint16(10, time, true);
		localView.setUint16(12, date, true);
		localView.setUint32(14, crc, true);
		localView.setUint32(18, data.length, true);
		localView.setUint32(22, data.length, true);
		localView.setUint16(26, name.length, true);
		localView.setUint16(28, 0, true);
		local.set(name, 30);
		local.set(data, 30 + name.length);

		const central = new Uint8Array(46 + name.length);
		const centralView = new DataView(central.buffer);
		centralView.setUint32(0, 0x02014b50, true);
		centralView.setUint16(4, 20, true); // version made by
		centralView.setUint16(6, 20, true);
		centralView.setUint16(8, 0x0800, true);
		centralView.setUint16(10, 0, true);
		centralView.setUint16(12, time, true);
		centralView.setUint16(14, date, true);
		centralView.setUint32(16, crc, true);
		centralView.setUint32(20, data.length, true);
		centralView.setUint32(24, data.length, true);
		centralView.setUint16(28, name.length, true);
		centralView.setUint32(42, offset, true);
		central.set(name, 46);

		locals.push(local);
		centrals.push(central);
		offset += local.length;
	}

	const centralSize = centrals.reduce((total, central) => total + central.length, 0);
	const end = new Uint8Array(22);
	const endView = new DataView(end.buffer);
	endView.setUint32(0, 0x06054b50, true);
	endView.setUint16(8, centrals.length, true);
	endView.setUint16(10, centrals.length, true);
	endView.setUint32(12, centralSize, true);
	endView.setUint32(16, offset, true);

	const archive = new Uint8Array(offset + centralSize + end.length);
	let position = 0;
	for (const part of [...locals, ...centrals, end]) {
		archive.set(part, position);
		position += part.length;
	}
	return archive;
}
