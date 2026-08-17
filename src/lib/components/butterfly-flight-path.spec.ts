import { describe, expect, it } from 'vitest';
import {
	calculateFlightDuration,
	createFigureEightPath,
	createNaturalFlightPath
} from './butterfly-flight-path';

const fixedRandom = () => 0.75;

describe('createNaturalFlightPath', () => {
	it('returns a valid no-op frame for identical positions', () => {
		expect(createNaturalFlightPath({ x: 40, y: 80 }, { x: 40, y: 80 }, fixedRandom)).toEqual([
			{ x: 40, y: 80, offset: 0, angle: 0 }
		]);
	});

	it('preserves anchors and distributes offsets by travelled distance', () => {
		const path = createNaturalFlightPath({ x: 20, y: 40 }, { x: 620, y: 280 }, fixedRandom);

		expect(path[0]).toMatchObject({ x: 20, y: 40, offset: 0 });
		expect(path.at(-1)).toMatchObject({ x: 620, y: 280, offset: 1 });
		expect(path.length).toBeGreaterThan(20);
		for (let index = 1; index < path.length; index += 1) {
			expect(path[index].offset).toBeGreaterThan(path[index - 1].offset);
		}
	});

	it('adds one sine peak to an ordinary long flight', () => {
		const path = createNaturalFlightPath({ x: 0, y: 0 }, { x: 500, y: 0 }, fixedRandom);
		const peaks = path.slice(1, -1).filter((point, index) => {
			const actualIndex = index + 1;
			return point.y > path[actualIndex - 1].y && point.y > path[actualIndex + 1].y;
		});

		expect(Math.max(...path.map((point) => point.y))).toBeGreaterThan(10);
		expect(peaks).toHaveLength(1);
	});

	it('uses two alternating peaks for very long flights', () => {
		const path = createNaturalFlightPath({ x: 0, y: 0 }, { x: 900, y: 0 }, fixedRandom);
		const verticalPositions = path.map((point) => point.y);

		expect(Math.max(...verticalPositions)).toBeGreaterThan(20);
		expect(Math.min(...verticalPositions)).toBeLessThan(-100);
	});

	it('takes off, turns to face the path, and lands vertically', () => {
		const path = createNaturalFlightPath({ x: 10, y: 80 }, { x: 510, y: 240 }, fixedRandom);
		const takeoff = path.slice(0, 7);
		const landing = path.slice(-7);
		const finalStep = {
			x: landing.at(-1)!.x - landing.at(-2)!.x,
			y: landing.at(-1)!.y - landing.at(-2)!.y
		};

		const initialStep = {
			x: takeoff[1].x - takeoff[0].x,
			y: takeoff[1].y - takeoff[0].y
		};
		expect(initialStep.y).toBeLessThan(0);
		expect(Math.abs(initialStep.x)).toBeLessThan(Math.abs(initialStep.y));
		expect(Math.min(...takeoff.map((point) => point.y))).toBeLessThan(takeoff[0].y - 5);
		expect(takeoff[0].angle).toBe(0);
		expect(path.some((point) => Math.abs(point.angle) > 20)).toBe(true);
		expect(landing.at(-1)!.y).toBeGreaterThan(landing[0].y);
		for (let index = 1; index < landing.length; index += 1) {
			expect(landing[index].y).toBeGreaterThan(landing[index - 1].y);
		}
		expect(Math.abs(finalStep.x)).toBeLessThan(Math.abs(finalStep.y));
		expect(landing.at(-1)!.angle).toBe(0);
	});

	it('keeps a continuous tangent through a mostly vertical journey', () => {
		const path = createNaturalFlightPath({ x: 640, y: 80 }, { x: 640, y: 520 }, fixedRandom, {
			landingLoopChance: 0
		});
		const joinIndex = 32;
		const incoming = Math.atan2(
			path[joinIndex].y - path[joinIndex - 1].y,
			path[joinIndex].x - path[joinIndex - 1].x
		);
		const outgoing = Math.atan2(
			path[joinIndex + 1].y - path[joinIndex].y,
			path[joinIndex + 1].x - path[joinIndex].x
		);
		const turn = Math.abs(Math.atan2(Math.sin(outgoing - incoming), Math.cos(outgoing - incoming)));

		expect(turn).toBeLessThan(Math.PI / 15);
	});

	it('reserves progressively more time for the final landing approach', () => {
		const path = createNaturalFlightPath({ x: 20, y: 40 }, { x: 620, y: 280 }, fixedRandom, {
			landingLoopChance: 0
		});
		const landingStart = path[Math.floor(path.length * 0.82)];
		const landingTimeShare = 1 - landingStart.offset;
		let totalDistance = 0;
		let landingDistance = 0;
		for (let index = 1; index < path.length; index += 1) {
			const distance = Math.hypot(
				path[index].x - path[index - 1].x,
				path[index].y - path[index - 1].y
			);
			totalDistance += distance;
			if (index > Math.floor(path.length * 0.82)) landingDistance += distance;
		}

		expect(landingTimeShare).toBeGreaterThan(landingDistance / totalDistance);
	});

	it('allocates more time to a curved path than a straight path of similar reach', () => {
		const straight = [
			{ x: 0, y: 0, offset: 0, angle: 0 },
			{ x: 100, y: 0, offset: 1, angle: 90 }
		];
		const curved = [
			{ x: 0, y: 0, offset: 0, angle: 0 },
			{ x: 50, y: 0, offset: 0.33, angle: 90 },
			{ x: 50, y: 50, offset: 0.66, angle: 180 },
			{ x: 100, y: 50, offset: 1, angle: 90 }
		];

		expect(calculateFlightDuration(curved, 100, 0)).toBeGreaterThan(
			calculateFlightDuration(straight, 100, 0)
		);
	});

	it('keeps every randomized landing-loop join tangent-continuous', () => {
		const turnAt = (path: ReturnType<typeof createNaturalFlightPath>, index: number) => {
			const incoming = Math.atan2(
				path[index].y - path[index - 1].y,
				path[index].x - path[index - 1].x
			);
			const outgoing = Math.atan2(
				path[index + 1].y - path[index].y,
				path[index + 1].x - path[index].x
			);
			return Math.abs(Math.atan2(Math.sin(outgoing - incoming), Math.cos(outgoing - incoming)));
		};

		for (let seed = 1; seed <= 40; seed += 1) {
			let state = seed;
			const random = () => {
				state = (state * 16_807) % 2_147_483_647;
				return (state - 1) / 2_147_483_646;
			};
			const path = createNaturalFlightPath({ x: 0, y: 0 }, { x: 900, y: 320 }, random, {
				landingLoopChance: 1
			});

			for (const joinIndex of [64, 88, 136]) {
				expect(turnAt(path, joinIndex)).toBeLessThan(Math.PI / 12);
			}
		}
	});

	it('can add one circular landing flourish without changing the destination', () => {
		const ordinary = createNaturalFlightPath({ x: 0, y: 0 }, { x: 600, y: 240 }, fixedRandom, {
			landingLoopChance: 0
		});
		const withLoop = createNaturalFlightPath({ x: 0, y: 0 }, { x: 600, y: 240 }, fixedRandom, {
			landingLoopChance: 1
		});

		expect(withLoop.length).toBeGreaterThan(ordinary.length + 30);
		expect(withLoop.at(-1)).toMatchObject({ x: 600, y: 240, offset: 1, angle: 0 });
	});

	it('continues an interrupted airborne heading without another vertical takeoff', () => {
		const path = createNaturalFlightPath({ x: 100, y: 100 }, { x: 600, y: 300 }, fixedRandom, {
			airborne: true,
			initialAngle: 90
		});

		expect(path[1].x).toBeGreaterThan(path[0].x);
		expect(Math.abs(path[1].y - path[0].y)).toBeLessThan(10);
	});

	it('creates a figure-eight variant that returns exactly to its anchor', () => {
		const path = createFigureEightPath({ x: 120, y: 240 }, 150, 82, fixedRandom);

		expect(path[0]).toMatchObject({ x: 120, y: 240, offset: 0 });
		expect(path.at(-1)).toMatchObject({ x: 120, y: 240, offset: 1 });
		expect(Math.min(...path.map((point) => point.x))).toBeLessThan(100);
		expect(Math.max(...path.map((point) => point.x))).toBeGreaterThan(140);
		for (let index = 1; index < path.length; index += 1) {
			expect(path[index].offset).toBeGreaterThan(path[index - 1].offset);
			const circularTurn =
				((((path[index].angle - path[index - 1].angle + 180) % 360) + 360) % 360) - 180;
			expect(Math.abs(circularTurn)).toBeLessThan(90);
		}
	});

	it('varies figure-eight performances while preserving the anchor', () => {
		const values = [0.1, 0.2, 0.3, 0.4, 0.1, 0.2, 0.3];
		let index = 0;
		const first = createFigureEightPath({ x: 120, y: 240 }, 150, 82, () => values[index++]);
		index = 0;
		const second = createFigureEightPath({ x: 120, y: 240 }, 150, 82, () => 1 - values[index++]);

		expect(first[0]).toMatchObject({ x: 120, y: 240, offset: 0 });
		expect(second[0]).toMatchObject({ x: 120, y: 240, offset: 0 });
		expect(first.at(-1)).toMatchObject({ x: 120, y: 240, offset: 1 });
		expect(second.at(-1)).toMatchObject({ x: 120, y: 240, offset: 1 });
		expect(first.slice(1, -1)).not.toEqual(second.slice(1, -1));
	});

	it('keeps short hops finite', () => {
		const path = createNaturalFlightPath({ x: 10, y: 10 }, { x: 80, y: 40 }, fixedRandom);

		expect(path.length).toBeGreaterThan(40);
		expect(path.every((point) => Number.isFinite(point.x + point.y + point.offset))).toBe(true);
	});
});
