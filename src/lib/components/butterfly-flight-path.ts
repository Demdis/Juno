export interface FlightPoint {
	x: number;
	y: number;
	offset: number;
	angle: number;
}

export interface FlightPosition {
	x: number;
	y: number;
}

interface FlightPathOptions {
	airborne?: boolean;
	initialAngle?: number;
	landingLoopChance?: number;
}

const CURVE_DISTANCE_THRESHOLD = 160;
const TWO_PEAK_DISTANCE_THRESHOLD = 700;

const smoothstep = (value: number) => value * value * (3 - 2 * value);
const clamp = (value: number, minimum: number, maximum: number) =>
	Math.max(minimum, Math.min(maximum, value));
const normalizeAngle = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;

function timingDistances(points: FlightPosition[]): number[] {
	const segmentDistances = points.map((point, index) =>
		index === 0 ? 0 : Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y)
	);
	const rawCurvatureCosts = points.map((point, index) => {
		const previous = points[Math.max(0, index - 1)];
		const next = points[Math.min(points.length - 1, index + 1)];
		const incoming = { x: point.x - previous.x, y: point.y - previous.y };
		const outgoing = { x: next.x - point.x, y: next.y - point.y };
		const incomingLength = Math.hypot(incoming.x, incoming.y);
		const outgoingLength = Math.hypot(outgoing.x, outgoing.y);
		if (incomingLength === 0 || outgoingLength === 0) return 1;
		const cosine = clamp(
			(incoming.x * outgoing.x + incoming.y * outgoing.y) / (incomingLength * outgoingLength),
			-1,
			1
		);
		const turn = Math.acos(cosine);
		const easedCurvature = smoothstep(clamp(turn / (Math.PI / 8), 0, 1));
		// Tight turns remain visibly slower, but never turn the final approach into a crawl.
		return 1 + easedCurvature * 0.9;
	});

	const smoothedCosts = rawCurvatureCosts.map((_, index) => {
		let weightedCost = 0;
		let totalWeight = 0;
		for (let offset = -3; offset <= 3; offset += 1) {
			const sampleIndex = clamp(index + offset, 0, rawCurvatureCosts.length - 1);
			const weight = 4 - Math.abs(offset);
			weightedCost += rawCurvatureCosts[sampleIndex] * weight;
			totalWeight += weight;
		}
		const progress = index / Math.max(1, rawCurvatureCosts.length - 1);
		const landingSlowdown = smoothstep(clamp((progress - 0.78) / 0.22, 0, 1));
		return (weightedCost / totalWeight) * (1 + landingSlowdown * 0.85);
	});

	const cumulative = [0];
	for (let index = 1; index < points.length; index += 1) {
		cumulative[index] = cumulative[index - 1] + segmentDistances[index] * smoothedCosts[index];
	}
	return cumulative;
}

export function calculateFlightDuration(
	path: FlightPoint[],
	maxSpeed: number,
	minimumDuration: number
): number {
	const timing = timingDistances(path);
	const weightedLength = timing[timing.length - 1] ?? 0;
	return Math.max(minimumDuration, (weightedLength / Math.max(40, maxSpeed)) * 1000);
}

function cubicBezier(
	start: FlightPosition,
	controlOne: FlightPosition,
	controlTwo: FlightPosition,
	end: FlightPosition,
	t: number
): FlightPosition {
	const inverse = 1 - t;
	return {
		x:
			inverse ** 3 * start.x +
			3 * inverse ** 2 * t * controlOne.x +
			3 * inverse * t ** 2 * controlTwo.x +
			t ** 3 * end.x,
		y:
			inverse ** 3 * start.y +
			3 * inverse ** 2 * t * controlOne.y +
			3 * inverse * t ** 2 * controlTwo.y +
			t ** 3 * end.y
	};
}

/**
 * Builds continuous cubic curves through takeoff, flight peaks, and landing.
 * Arc-length offsets and tangent-based rotation keep motion fluid.
 */
export function createNaturalFlightPath(
	from: FlightPosition,
	to: FlightPosition,
	random: () => number = Math.random,
	options: FlightPathOptions = {}
): FlightPoint[] {
	const deltaX = to.x - from.x;
	const deltaY = to.y - from.y;
	const directDistance = Math.hypot(deltaX, deltaY);
	if (directDistance === 0) return [{ ...from, offset: 0, angle: 0 }];

	const rise = Math.min(86, Math.max(42, directDistance * 0.11));
	const headingRadians = ((options.initialAngle ?? 0) - 90) * (Math.PI / 180);
	const headingVector = { x: Math.cos(headingRadians), y: Math.sin(headingRadians) };
	const departure = options.airborne
		? { x: from.x + headingVector.x * 64, y: from.y + headingVector.y * 64 }
		: { x: from.x, y: from.y - rise };
	const approach = { x: to.x, y: to.y - rise };
	const travelDeltaX = approach.x - departure.x;
	const travelDeltaY = approach.y - departure.y;
	const travelDistance = Math.hypot(travelDeltaX, travelDeltaY);
	const normalX = travelDistance === 0 ? 1 : -travelDeltaY / travelDistance;
	const normalY = travelDistance === 0 ? 0 : travelDeltaX / travelDistance;
	const baselineX = travelDistance === 0 ? 0 : travelDeltaX / travelDistance;
	const baselineY = travelDistance === 0 ? -1 : travelDeltaY / travelDistance;
	const peakCount = directDistance >= TWO_PEAK_DISTANCE_THRESHOLD ? 2 : 1;
	const direction = random() < 0.5 ? -1 : 1;
	const amplitude =
		directDistance >= CURVE_DISTANCE_THRESHOLD
			? Math.min(150, directDistance * (0.14 + random() * 0.14)) * direction
			: 0;
	const peaks: FlightPosition[] = [];
	for (let peakIndex = 0; peakIndex < peakCount; peakIndex += 1) {
		const progress = (peakIndex + 1) / (peakCount + 1);
		const alternatingDirection = peakIndex % 2 === 0 ? 1 : -1;
		peaks.push({
			x: departure.x + travelDeltaX * progress + normalX * amplitude * alternatingDirection,
			y: departure.y + travelDeltaY * progress + normalY * amplitude * alternatingDirection
		});
	}

	const positions: FlightPosition[] = [];
	const firstPeak = peaks[0];
	const takeoffControlOne = options.airborne
		? { x: from.x + headingVector.x * 72, y: from.y + headingVector.y * 72 }
		: { x: from.x, y: from.y - rise * 0.86 };
	const firstCurveDistance = Math.hypot(firstPeak.x - from.x, firstPeak.y - from.y);
	const takeoffControlTwo = {
		x: firstPeak.x - baselineX * firstCurveDistance * 0.25,
		y: firstPeak.y - baselineY * firstCurveDistance * 0.25
	};
	const curveSamples = 32;
	for (let sample = 0; sample <= curveSamples; sample += 1) {
		positions.push(
			cubicBezier(from, takeoffControlOne, takeoffControlTwo, firstPeak, sample / curveSamples)
		);
	}

	for (let peakIndex = 1; peakIndex < peaks.length; peakIndex += 1) {
		const previousPeak = peaks[peakIndex - 1];
		const nextPeak = peaks[peakIndex];
		const peakDistance = Math.hypot(nextPeak.x - previousPeak.x, nextPeak.y - previousPeak.y);
		const controlDistance = peakDistance * 0.28;
		for (let sample = 1; sample <= curveSamples; sample += 1) {
			positions.push(
				cubicBezier(
					previousPeak,
					{
						x: previousPeak.x + baselineX * controlDistance,
						y: previousPeak.y + baselineY * controlDistance
					},
					{
						x: nextPeak.x - baselineX * controlDistance,
						y: nextPeak.y - baselineY * controlDistance
					},
					nextPeak,
					sample / curveSamples
				)
			);
		}
	}

	let landingStart = peaks[peaks.length - 1];
	let landingExitTangent: FlightPosition | undefined;
	const landingLoopChance = clamp(options.landingLoopChance ?? 0.22, 0, 1);
	if (directDistance >= CURVE_DISTANCE_THRESHOLD && random() < landingLoopChance) {
		const radius = Math.min(46, Math.max(30, directDistance * 0.065));
		const turnDirection = random() < 0.5 ? -1 : 1;
		const startAngle = Math.atan2(-turnDirection * baselineX, turnDirection * baselineY);
		const loopEntry = { x: to.x, y: to.y - rise * 1.35 };
		const loopCenter = {
			x: loopEntry.x - Math.cos(startAngle) * radius,
			y: loopEntry.y - Math.sin(startAngle) * radius
		};
		const loopSamples = 48;
		const loopPoints: FlightPosition[] = [];
		for (let sample = 0; sample <= loopSamples; sample += 1) {
			const progress = sample / loopSamples;
			const angle = startAngle + turnDirection * progress * Math.PI * 1.72;
			const tighteningRadius = radius * (1 - progress * 0.48);
			loopPoints.push({
				x: loopCenter.x + Math.cos(angle) * tighteningRadius,
				y: loopCenter.y + Math.sin(angle) * tighteningRadius
			});
		}
		const approachSamples = 24;
		for (let sample = 1; sample <= approachSamples; sample += 1) {
			positions.push(
				cubicBezier(
					landingStart,
					{
						x: landingStart.x + baselineX * radius * 1.1,
						y: landingStart.y + baselineY * radius * 1.1
					},
					{
						x: loopEntry.x - baselineX * radius * 0.72,
						y: loopEntry.y - baselineY * radius * 0.72
					},
					loopEntry,
					sample / approachSamples
				)
			);
		}
		positions.push(...loopPoints.slice(1));
		landingStart = loopPoints[loopPoints.length - 1];
		const previousLoopPoint = loopPoints[loopPoints.length - 2];
		const exitTangentX = landingStart.x - previousLoopPoint.x;
		const exitTangentY = landingStart.y - previousLoopPoint.y;
		const exitLength = Math.hypot(exitTangentX, exitTangentY) || 1;
		landingExitTangent = {
			x: (exitTangentX / exitLength) * radius * 0.72,
			y: (exitTangentY / exitLength) * radius * 0.72
		};
	}

	const landingControlOne = landingExitTangent
		? {
				x: landingStart.x + landingExitTangent.x,
				y: landingStart.y + landingExitTangent.y
			}
		: {
				x:
					landingStart.x +
					baselineX * Math.hypot(to.x - landingStart.x, to.y - landingStart.y) * 0.25,
				y:
					landingStart.y +
					baselineY * Math.hypot(to.x - landingStart.x, to.y - landingStart.y) * 0.25
			};
	const landingControlTwo = { x: to.x, y: to.y - rise * 0.72 };
	const landingSamples = 28;
	for (let sample = 1; sample <= landingSamples; sample += 1) {
		positions.push(
			cubicBezier(landingStart, landingControlOne, landingControlTwo, to, sample / landingSamples)
		);
	}
	positions[0] = { ...from };
	positions[positions.length - 1] = { ...to };

	// Add a subtle perpendicular texture so long flights do not feel constrained to a rail.
	if (directDistance >= CURVE_DISTANCE_THRESHOLD) {
		const smoothPositions = positions.map((position) => ({ ...position }));
		const smoothTravelled = [0];
		for (let index = 1; index < smoothPositions.length; index += 1) {
			smoothTravelled[index] =
				smoothTravelled[index - 1] +
				Math.hypot(
					smoothPositions[index].x - smoothPositions[index - 1].x,
					smoothPositions[index].y - smoothPositions[index - 1].y
				);
		}
		const smoothLength = smoothTravelled[smoothTravelled.length - 1] || 1;
		const wiggleAmplitude = Math.min(18, Math.max(8, directDistance * 0.016));
		// Roughly one lateral cycle per 220px makes the drift visibly distinct from the
		// broad macro curve instead of being absorbed into it as another gentle bend.
		const wiggleCount = clamp(directDistance / 220, 2.2, 6);
		const wigglePhase = random() * Math.PI * 2;
		for (let index = 1; index < positions.length - 1; index += 1) {
			const progress = smoothTravelled[index] / smoothLength;
			const previous = smoothPositions[index - 1];
			const next = smoothPositions[index + 1];
			const tangentX = next.x - previous.x;
			const tangentY = next.y - previous.y;
			const tangentLength = Math.hypot(tangentX, tangentY) || 1;
			const envelope =
				smoothstep(clamp((progress - 0.06) / 0.16, 0, 1)) *
				smoothstep(clamp((0.78 - progress) / 0.18, 0, 1));
			const wiggle =
				wiggleAmplitude * envelope * Math.sin(progress * Math.PI * 2 * wiggleCount + wigglePhase);
			positions[index] = {
				x: smoothPositions[index].x + (-tangentY / tangentLength) * wiggle,
				y: smoothPositions[index].y + (tangentX / tangentLength) * wiggle
			};
		}
	}

	// The path is assembled from several independently sampled curves. Even with matching analytic
	// tangents, finite polyline samples can expose a small visual corner at a join. Two light
	// corner-cutting passes preserve the route while making the rendered and animated tangent field
	// continuous across takeoff, optional loops, sine drift, and landing.
	for (let pass = 0; pass < 2; pass += 1) {
		const source = positions.map((position) => ({ ...position }));
		for (let index = 1; index < positions.length - 1; index += 1) {
			positions[index] = {
				x: source[index - 1].x * 0.18 + source[index].x * 0.64 + source[index + 1].x * 0.18,
				y: source[index - 1].y * 0.18 + source[index].y * 0.64 + source[index + 1].y * 0.18
			};
		}
	}

	const travelled = timingDistances(positions);
	const totalLength = travelled[travelled.length - 1];
	const takeoffFraction = options.airborne ? 0 : rise / totalLength;
	const landingFraction = rise / totalLength;
	const speedVariation = 0.012 + random() * 0.006;
	let previousFacingAngle = options.initialAngle ?? 0;

	return positions.map((position, index) => {
		const distanceOffset = travelled[index] / totalLength;
		const speedTextureEnvelope = Math.sin(distanceOffset * Math.PI) ** 2;
		const offset = clamp(
			distanceOffset +
				speedVariation * speedTextureEnvelope * Math.sin(distanceOffset * Math.PI * 4),
			0,
			1
		);
		const previous = positions[Math.max(0, index - 1)];
		const next = positions[Math.min(positions.length - 1, index + 1)];
		const curveHeading = Math.atan2(next.y - previous.y, next.x - previous.x) * (180 / Math.PI);
		// The butterfly's visual front is the top of its body, 90° counter-clockwise from +x.
		let facingAngle = normalizeAngle(curveHeading + 90);
		while (facingAngle - previousFacingAngle > 180) facingAngle -= 360;
		while (facingAngle - previousFacingAngle < -180) facingAngle += 360;
		previousFacingAngle = facingAngle;

		const turnIn = options.airborne
			? 1
			: smoothstep(
					clamp((offset - takeoffFraction * 0.55) / Math.max(0.08, takeoffFraction * 1.5), 0, 1)
				);
		const turnOut = smoothstep(
			clamp((1 - offset - landingFraction * 0.35) / Math.max(0.1, landingFraction * 1.7), 0, 1)
		);

		return {
			...position,
			offset,
			angle: facingAngle * Math.min(turnIn, turnOut)
		};
	});
}

/** Creates a natural figure-eight variant that returns exactly to its starting anchor. */
export function createFigureEightPath(
	origin: FlightPosition,
	width = 150,
	height = 82,
	random: () => number = Math.random
): FlightPoint[] {
	const positions: FlightPosition[] = [];
	const samples = 56;
	const rotation = (random() - 0.5) * 0.34;
	const lobeBias = (random() - 0.5) * 0.2;
	const lift = 0.58 + random() * 0.16;
	const loopHeight = 0.38 + random() * 0.12;
	const direction = random() < 0.5 ? -1 : 1;
	const cosine = Math.cos(rotation);
	const sine = Math.sin(rotation);

	for (let index = 0; index <= samples; index += 1) {
		const progress = index / samples;
		const phase = progress * Math.PI * 2 * direction;
		const localX = Math.sin(phase) * width * 0.5 * (1 + lobeBias * Math.cos(phase));
		const localY =
			-Math.sin(progress * Math.PI) * height * lift + Math.sin(phase * 2) * height * loopHeight;
		positions.push({
			x: origin.x + localX * cosine - localY * sine,
			y: origin.y + localX * sine + localY * cosine
		});
	}
	positions[0] = { ...origin };
	positions[positions.length - 1] = { ...origin };

	const travelled = timingDistances(positions);
	const totalLength = travelled[travelled.length - 1];
	let previousFacingAngle = 0;

	return positions.map((position, index) => {
		const offset = travelled[index] / totalLength;
		const previous = positions[Math.max(0, index - 1)];
		const next = positions[Math.min(positions.length - 1, index + 1)];
		const heading = Math.atan2(next.y - previous.y, next.x - previous.x) * (180 / Math.PI);
		let facingAngle = normalizeAngle(heading + 90);
		while (facingAngle - previousFacingAngle > 180) facingAngle -= 360;
		while (facingAngle - previousFacingAngle < -180) facingAngle += 360;
		previousFacingAngle = facingAngle;
		const turnIn = smoothstep(clamp(offset / 0.14, 0, 1));
		const turnOut = smoothstep(clamp((1 - offset) / 0.16, 0, 1));
		const restingAngle = Math.round(facingAngle / 360) * 360;
		const angle =
			offset < 0.5 ? facingAngle * turnIn : restingAngle + (facingAngle - restingAngle) * turnOut;
		return { ...position, offset, angle };
	});
}
