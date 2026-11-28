import { describe, expect, it } from 'vitest';
import { crc32, createZip } from './zip';

const readEntries = (archive: Uint8Array) => {
	const view = new DataView(archive.buffer, archive.byteOffset, archive.byteLength);
	const endOffset = archive.length - 22;
	expect(view.getUint32(endOffset, true)).toBe(0x06054b50);
	const count = view.getUint16(endOffset + 10, true);
	let position = view.getUint32(endOffset + 16, true);
	const decoder = new TextDecoder();
	return Array.from({ length: count }, () => {
		expect(view.getUint32(position, true)).toBe(0x02014b50);
		const crc = view.getUint32(position + 16, true);
		const size = view.getUint32(position + 24, true);
		const nameLength = view.getUint16(position + 28, true);
		const localOffset = view.getUint32(position + 42, true);
		const name = decoder.decode(archive.subarray(position + 46, position + 46 + nameLength));
		position += 46 + nameLength;
		expect(view.getUint32(localOffset, true)).toBe(0x04034b50);
		const localNameLength = view.getUint16(localOffset + 26, true);
		const start = localOffset + 30 + localNameLength;
		const data = archive.subarray(start, start + size);
		expect(crc32(data)).toBe(crc);
		return { name, text: decoder.decode(data) };
	});
};

describe('createZip', () => {
	it('computes the standard CRC-32', () => {
		expect(crc32(new TextEncoder().encode('hello'))).toBe(0x3610a686);
	});

	it('stores entries readable through the central directory', () => {
		const archive = createZip([
			{ path: 'configuration.json', data: '{"ok":true}' },
			{ path: 'charts/statement-001.png', data: new Uint8Array([137, 80, 78, 71]) },
			{ path: 'README.txt', data: 'Názov – ünïcode' }
		]);
		const entries = readEntries(archive);
		expect(entries.map(({ name }) => name)).toEqual([
			'configuration.json',
			'charts/statement-001.png',
			'README.txt'
		]);
		expect(entries[0].text).toBe('{"ok":true}');
		expect(entries[2].text).toBe('Názov – ünïcode');
	});

	it('rejects duplicate paths', () => {
		expect(() =>
			createZip([
				{ path: 'a.txt', data: 'a' },
				{ path: 'a.txt', data: 'b' }
			])
		).toThrow();
	});
});
