const WAVE_WIDTH = 240;
const WAVE_HEIGHT = 44;

export type WavePoint = { x: number; y: number };

function round(value: number) {
	return Math.round(value * 10) / 10;
}

function clamp(value: number, min = 0, max = 1) {
	return Math.min(max, Math.max(min, value));
}

function randomBetween(min: number, max: number) {
	return min + Math.random() * (max - min);
}

function randomHeight(edge: boolean) {
	return edge ? randomBetween(18, 30) : randomBetween(10, 34);
}

export function createWavePath(points: WavePoint[]) {
	const first = points[0];
	if (!first) return `M0 ${WAVE_HEIGHT}V${WAVE_HEIGHT}H0Z`;

	let path = `M${round(first.x)} ${round(first.y)}`;
	for (let index = 0; index < points.length - 1; index += 1) {
		const previous = points[index - 1] ?? points[index];
		const current = points[index];
		const next = points[index + 1];
		const after = points[index + 2] ?? next;
		if (!previous || !current || !next || !after) continue;

		const control1X = current.x + (next.x - previous.x) / 6;
		const control1Y = current.y + (next.y - previous.y) / 6;
		const control2X = next.x - (after.x - current.x) / 6;
		const control2Y = next.y - (after.y - current.y) / 6;
		path += `C${round(control1X)} ${round(control1Y)} ${round(control2X)} ${round(control2Y)} ${round(next.x)} ${round(next.y)}`;
	}

	return `${path}V${WAVE_HEIGHT}H0Z`;
}

export function createRandomWavePoints(): WavePoint[] {
	const points: WavePoint[] = [{ x: 0, y: randomHeight(true) }];
	let x = randomBetween(28, 48);
	while (x < WAVE_WIDTH - 30) {
		points.push({ x: round(x), y: randomHeight(false) });
		x += randomBetween(28, 54);
	}
	points.push({ x: WAVE_WIDTH, y: randomHeight(true) });
	return points;
}

export function wavePathAtProgress(points: WavePoint[], progress: number) {
	const travel = 0.42;
	return createWavePath(
		points.map((point) => {
			const start = (point.x / WAVE_WIDTH) * travel;
			const local = clamp((progress - start) / (1 - travel));
			return {
				x: point.x,
				y: WAVE_HEIGHT + (point.y - WAVE_HEIGHT) * local
			};
		})
	);
}

export function createFlatWavePath() {
	return createWavePath([
		{ x: 0, y: WAVE_HEIGHT },
		{ x: WAVE_WIDTH / 2, y: WAVE_HEIGHT },
		{ x: WAVE_WIDTH, y: WAVE_HEIGHT }
	]);
}

export function createRandomWavePath() {
	return createWavePath(createRandomWavePoints());
}
