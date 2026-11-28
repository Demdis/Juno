/*
 * Adapted from Blobatar (https://github.com/Alain00/blobatar), version 0.2.0.
 *
 * MIT License
 * Copyright (c) 2026 Alain
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

export interface BlobatarShape {
	cx: number;
	cy: number;
	rx: number;
	ry: number;
	n?: number;
	rot?: number;
}

export interface BlobatarLayout {
	shape: 'round' | 'boxy' | 'organic' | 'cloud' | 'sun' | 'nub';
	body: BlobatarShape & { radii: number[] };
	petals: Array<{ cx: number; cy: number; r: number }>;
	eyes: [BlobatarShape, BlobatarShape];
	headColor: string;
	eyeColor: string;
}

interface Oklch {
	l: number;
	c: number;
	h: number;
}

interface Traits {
	(key: string): number;
	num(key: string, min: number, max: number): number;
	int(key: string, min: number, max: number): number;
	jitter(key: string, amount: number): number;
}

const utf8 = new TextEncoder();

function feed(initial: number, bytes: Uint8Array): number {
	let hash = initial;
	for (const byte of bytes) {
		hash = Math.imul(hash ^ byte, 3432918353);
		hash = (hash << 13) | (hash >>> 19);
	}
	return hash;
}

function finalize(initial: number): number {
	let hash = initial;
	hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
	hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
	return (hash ^ (hash >>> 16)) >>> 0;
}

function createTraits(seed: string): Traits {
	const normalizedSeed = seed.normalize('NFC').trim().toLowerCase();
	const state = feed(1779033703 ^ normalizedSeed.length, utf8.encode(normalizedSeed));
	const trait = ((key: string) =>
		finalize(feed(feed(state, Uint8Array.of(0xff)), utf8.encode(key))) / 4294967296) as Traits;
	trait.num = (key, min, max) => min + trait(key) * (max - min);
	trait.int = (key, min, max) => min + Math.floor(trait(key) * (max - min + 1));
	trait.jitter = (key, amount) => (trait(key) * 2 - 1) * amount;
	return trait;
}

function toLinear({ l, c, h }: Oklch): [number, number, number] {
	const radians = (h * Math.PI) / 180;
	const a = c * Math.cos(radians);
	const b = c * Math.sin(radians);
	const lRoot = l + 0.3963377774 * a + 0.2158037573 * b;
	const mRoot = l - 0.1055613458 * a - 0.0638541728 * b;
	const sRoot = l - 0.0894841775 * a - 1.291485548 * b;
	const light = lRoot ** 3;
	const medium = mRoot ** 3;
	const short = sRoot ** 3;
	return [
		4.0767416621 * light - 3.3077115913 * medium + 0.2309699292 * short,
		-1.2684380046 * light + 2.6097574011 * medium - 0.3413193965 * short,
		-0.0041960863 * light - 0.7034186147 * medium + 1.707614701 * short
	];
}

function resolveColor(color: Oklch): [number, number, number] {
	let rgb = toLinear(color);
	if (!rgb.every((value) => value >= -1e-4 && value <= 1 + 1e-4)) {
		let low = 0;
		let high = color.c;
		for (let index = 0; index < 12; index += 1) {
			const middle = (low + high) / 2;
			if (toLinear({ ...color, c: middle }).every((value) => value >= -1e-4 && value <= 1 + 1e-4)) {
				low = middle;
			} else {
				high = middle;
			}
		}
		rgb = toLinear({ ...color, c: low });
	}
	return rgb.map((value) => Math.min(1, Math.max(0, value))) as [number, number, number];
}

function contrast(first: Oklch, second: Oklch): number {
	const luminance = (color: Oklch) => {
		const [red, green, blue] = resolveColor(color);
		return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
	};
	const firstLuminance = luminance(first);
	const secondLuminance = luminance(second);
	return (
		(Math.max(firstLuminance, secondLuminance) + 0.05) /
		(Math.min(firstLuminance, secondLuminance) + 0.05)
	);
}

function ensureContrast(foreground: Oklch, background: Oklch, minimum: number): Oklch {
	if (contrast(foreground, background) >= minimum) return foreground;
	const lean = foreground.l >= background.l ? 1 : -1;
	for (const direction of [lean, -lean]) {
		const probe = { ...foreground };
		for (let index = 0; index < 60; index += 1) {
			probe.l = Math.min(1, Math.max(0, probe.l + direction * 0.02));
			if (contrast(probe, background) >= minimum) return probe;
			if (probe.l === 0 || probe.l === 1) break;
		}
	}
	const black = { ...foreground, l: 0, c: 0 };
	const white = { ...foreground, l: 1, c: 0 };
	return contrast(black, background) >= contrast(white, background) ? black : white;
}

function toHex(color: Oklch): string {
	return `#${resolveColor(color)
		.map((value) => {
			const encoded = value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055;
			return Math.round(encoded * 255)
				.toString(16)
				.padStart(2, '0');
		})
		.join('')}`;
}

function colors(trait: Traits): { headColor: string; eyeColor: string } {
	const hue = trait.num('hue', 0, 360);
	const toneValue = trait('tone');
	const tone =
		toneValue < 0.2
			? { l: 0.86, c: 0.085 }
			: toneValue < 0.36
				? { l: 0.9, c: 0.028 }
				: toneValue < 0.62
					? { l: 0.73, c: 0.135 }
					: toneValue < 0.8
						? { l: 0.62, c: 0.165 }
						: toneValue < 0.93
							? { l: 0.87, c: 0.16 }
							: { l: 0.34, c: 0.035 };
	const darkSurface = { l: 0.145, c: 0, h: 0 };
	const background = { l: 0.965, c: 0.01, h: hue };
	let head = ensureContrast({ ...tone, h: hue }, darkSurface, 1.5);
	let eye = head.l >= 0.5 ? { l: 0.17, c: 0.02, h: hue } : { l: 0.97, c: 0.012, h: hue };
	head = ensureContrast(head, background, 1.25);
	eye = ensureContrast(eye, head, 4.5);
	return {
		headColor: toHex(head),
		eyeColor: toHex(eye)
	};
}

export function createBlobatar(seed: string): BlobatarLayout {
	const trait = createTraits(seed);
	const shapeValue = trait('shape');
	const shape =
		shapeValue < 0.28
			? 'round'
			: shapeValue < 0.58
				? 'organic'
				: shapeValue < 0.72
					? 'boxy'
					: shapeValue < 0.84
						? 'nub'
						: shapeValue < 0.93
							? 'cloud'
							: 'sun';
	const core = { round: 1, boxy: 0.86, organic: 0.98, cloud: 0.78, sun: 0.7, nub: 0.88 };
	const radius = trait.num('body.r', 31, 38) * core[shape];
	const rx = radius;
	const ry = radius * trait.num('body.ratio', 0.92, 1.08);
	const body = {
		cx: 50 + trait.jitter('body.x', 1.5),
		cy: 50 + trait.jitter('body.y', 1.5),
		rx,
		ry,
		n: shape === 'boxy' ? trait.num('body.n', 3.4, 6) : trait.num('body.n', 1.9, 2.5),
		rot: shape === 'boxy' ? trait.num('body.rot', -20, 20) : 0,
		radii: Array.from(
			{ length: trait.int('body.pts', 6, 8) },
			(_, index) => 1 + trait.jitter(`body.r${index}`, 0.16)
		)
	};

	const gazeX = trait.jitter('gaze.x', 0.09) * rx;
	const gazeY = trait.num('gaze.y', -0.2, 0.08) * ry;
	const initialEyeRadius = trait.num('eye.rx', 0.075, 0.105) * rx;
	const ratio = trait.num('eye.ratio', 1.9, 3.2);
	const scale = trait.num('eye.scale', 0.78, 1.24);
	const stretch = trait.num('eye.stretch', 0.85, 1.18);
	const clearance = trait.num('eye.gap', 0.1, 0.24) * rx;
	const wide = initialEyeRadius * Math.max(1, scale);
	const tall = initialEyeRadius * ratio * Math.max(1, scale * stretch);
	const initialGap = wide + rx * 0.03 + clearance;
	const tight = shape === 'organic' || shape === 'cloud' ? Math.min(...body.radii) * 0.95 : 1;
	const needed = (Math.abs(gazeX) + initialGap + Math.hypot(wide, tall)) / rx;
	const fit = needed > tight * 0.9 ? (tight * 0.9) / needed : 1;
	const eyeRadius = initialEyeRadius * fit;
	const gap = initialGap * fit;
	const eyeRy = eyeRadius * ratio;
	const room = Math.max(0, Math.min(1, (clearance * fit) / (tall * fit)));
	const leanBound = Math.min(12, (Math.asin(room) * 180) / Math.PI);
	const lean = trait.num('eye.lean', -1, 1) * leanBound;
	const secondLean = Math.max(-12, Math.min(12, lean + trait.jitter('eye.lean2', 3.5)));

	const petals: Array<{ cx: number; cy: number; r: number }> = [];
	if (shape === 'sun') {
		const count = trait.int('sun.n', 6, 9);
		const distance = radius * trait.num('sun.dist', 1, 1.08);
		const petalRadius = radius * trait.num('sun.r', 0.2, 0.26);
		const offset = trait.num('sun.rot', 0, 2 * Math.PI);
		for (let index = 0; index < count; index += 1) {
			const angle = offset + (2 * Math.PI * index) / count;
			petals.push({
				cx: body.cx + Math.cos(angle) * distance,
				cy: body.cy + Math.sin(angle) * distance,
				r: petalRadius
			});
		}
	} else if (shape === 'cloud') {
		const count = trait.int('cloud.n', 4, 6);
		for (let index = 0; index < count; index += 1) {
			const angle = Math.PI + (Math.PI * (index + 0.5)) / count;
			petals.push({
				cx: body.cx + Math.cos(angle) * radius * 0.8,
				cy: body.cy + Math.sin(angle) * radius * 0.5,
				r: radius * trait.num(`cloud.r${index}`, 0.44, 0.62)
			});
		}
	} else if (shape === 'nub') {
		const count = trait.int('nub.n', 1, 2);
		for (let index = 0; index < count; index += 1) {
			const angle = trait.num(`nub.a${index}`, 0, 2 * Math.PI);
			petals.push({
				cx: body.cx + Math.cos(angle) * radius * 0.88,
				cy: body.cy + Math.sin(angle) * radius * 0.88,
				r: radius * trait.num(`nub.r${index}`, 0.24, 0.4)
			});
		}
	}

	return {
		shape,
		body,
		petals,
		eyes: [
			{
				cx: body.cx + gazeX - gap,
				cy: body.cy + gazeY,
				rx: eyeRadius,
				ry: eyeRy,
				n: trait.num('eye.n', 3.5, 6),
				rot: lean
			},
			{
				cx: body.cx + gazeX + gap,
				cy: body.cy + gazeY + trait.jitter('eye.dy', 0.04) * ry,
				rx: eyeRadius * scale,
				ry: eyeRy * scale * stretch,
				n: trait.num('eye.n', 3.5, 6),
				rot: secondLean
			}
		],
		...colors(trait)
	};
}

function rounded(value: number): string {
	const result = Math.round(value * 100) / 100;
	return Object.is(result, -0) ? '0' : String(result);
}

export function superellipsePath({ cx, cy, rx, ry, n = 4, rot = 0 }: BlobatarShape): string {
	const factor = Math.min(1, (8 * 2 ** (-1 / n) - 4) / 3);
	const points: Array<[number, number]> = [
		[rx, 0],
		[rx, ry * factor],
		[rx * factor, ry],
		[0, ry],
		[-rx * factor, ry],
		[-rx, ry * factor],
		[-rx, 0],
		[-rx, -ry * factor],
		[-rx * factor, -ry],
		[0, -ry],
		[rx * factor, -ry],
		[rx, -ry * factor],
		[rx, 0]
	];
	const radians = (rot * Math.PI) / 180;
	const cosine = Math.cos(radians);
	const sine = Math.sin(radians);
	const pointAt = (index: number) => {
		const [x, y] = points[index];
		return `${rounded(cx + x * cosine - y * sine)} ${rounded(cy + x * sine + y * cosine)}`;
	};
	let path = `M${pointAt(0)}`;
	for (let index = 1; index < 13; index += 3) {
		path += `C${pointAt(index)} ${pointAt(index + 1)} ${pointAt(index + 2)}`;
	}
	return `${path}Z`;
}

export function blobPath({ cx, cy, rx, ry, radii, rot = 0 }: BlobatarLayout['body']): string {
	const count = radii.length;
	const offset = (rot * Math.PI) / 180;
	const points: Array<[number, number]> = radii.map((radius, index) => {
		const angle = offset + (2 * Math.PI * index) / count;
		return [cx + rx * radius * Math.cos(angle), cy + ry * radius * Math.sin(angle)];
	});
	const pointAt = (index: number) => points[((index % count) + count) % count];
	let path = `M${rounded(pointAt(0)[0])} ${rounded(pointAt(0)[1])}`;
	for (let index = 0; index < count; index += 1) {
		const [x0, y0] = pointAt(index - 1);
		const [x1, y1] = pointAt(index);
		const [x2, y2] = pointAt(index + 1);
		const [x3, y3] = pointAt(index + 2);
		path +=
			`C${rounded(x1 + (x2 - x0) / 6)} ${rounded(y1 + (y2 - y0) / 6)}` +
			` ${rounded(x2 - (x3 - x1) / 6)} ${rounded(y2 - (y3 - y1) / 6)}` +
			` ${rounded(x2)} ${rounded(y2)}`;
	}
	return `${path}Z`;
}
