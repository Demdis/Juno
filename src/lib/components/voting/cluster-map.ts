export type ClusterMapPoint = {
	x: number;
	y: number;
	clusterId: string;
};

export type ClusterMapCluster = {
	id: string;
	label: string;
	centerX: number;
	centerY: number;
};

export type ClusterMapData = {
	clusters: readonly ClusterMapCluster[];
	points: readonly ClusterMapPoint[];
	me?: ClusterMapPoint | null;
};

export type PlacedClusterMapPoint = ClusterMapPoint & {
	cx: number;
	cy: number;
	color: string;
};

export type PlacedClusterMapLabel = {
	id: string;
	label: string;
	cx: number;
	cy: number;
	color: string;
	anchor: 'start' | 'middle' | 'end';
};

export type PlacedClusterOutline = {
	id: string;
	label: string;
	color: string;
	path: string;
	count: number;
	includesYou: boolean;
};

export type ClusterMapLayout = {
	viewBox: string;
	width: number;
	height: number;
	radius: number;
	points: PlacedClusterMapPoint[];
	me: PlacedClusterMapPoint | null;
	labels: PlacedClusterMapLabel[];
	outlines: PlacedClusterOutline[];
	you: { cx: number; cy: number; labelY: number; color: string } | null;
};

export const CLUSTER_MAP_ELEMENT_ID = 'conversation-cluster-map';

const MIN_MAP_OUTLINE_POINTS = 20;
const MIN_GROUP_OUTLINE_POINTS = 6;

export const CLUSTER_MAP_WIDTH = 400;
export const CLUSTER_MAP_HEIGHT = 300;
export const CLUSTER_MAP_VIEWBOX = `-${CLUSTER_MAP_WIDTH / 2} -${CLUSTER_MAP_HEIGHT / 2} ${CLUSTER_MAP_WIDTH} ${CLUSTER_MAP_HEIGHT}`;

const CLUSTER_COLORS = [
	'var(--color-chart-1)',
	'var(--color-chart-2)',
	'var(--color-chart-3)',
	'var(--color-chart-4)',
	'var(--color-chart-5)'
] as const;

export function clusterDotRadius(pointCount: number): number {
	return Math.min(7, Math.max(0.6, 16 / Math.sqrt(Math.max(pointCount, 1))));
}

export function clusterColor(index: number): string {
	return CLUSTER_COLORS[
		((index % CLUSTER_COLORS.length) + CLUSTER_COLORS.length) % CLUSTER_COLORS.length
	];
}

export function clusterColorById(
	clusters: readonly ClusterMapCluster[],
	clusterId: string
): string {
	const index = clusters.findIndex((cluster) => cluster.id === clusterId);
	return clusterColor(index < 0 ? 0 : index);
}

export function layoutClusterMap(data: ClusterMapData): ClusterMapLayout | null {
	const me = data.me ?? null;
	const allPoints = me ? [...data.points, me] : [...data.points];
	if (allPoints.length === 0) {
		return null;
	}

	const extrema = [
		...allPoints,
		...data.clusters.map((cluster) => ({ x: cluster.centerX, y: cluster.centerY }))
	];
	const maxX = Math.max(1e-6, ...extrema.map((point) => Math.abs(point.x)));
	const maxY = Math.max(1e-6, ...extrema.map((point) => Math.abs(point.y)));
	const scaleX = CLUSTER_MAP_WIDTH / 2.4 / maxX;
	const scaleY = CLUSTER_MAP_HEIGHT / 2.8 / maxY;
	const radius = clusterDotRadius(allPoints.length);
	const colorFor = (clusterId: string) => clusterColorById(data.clusters, clusterId);
	const place = (point: ClusterMapPoint): PlacedClusterMapPoint => ({
		...point,
		cx: point.x * scaleX,
		cy: -point.y * scaleY,
		color: colorFor(point.clusterId)
	});

	const placedPoints = data.points.map(place);
	const placedMe = me ? place(me) : null;
	const membersByCluster = new Map<string, PlacedClusterMapPoint[]>();
	for (const point of placedMe ? [...placedPoints, placedMe] : placedPoints) {
		const members = membersByCluster.get(point.clusterId) ?? [];
		members.push(point);
		membersByCluster.set(point.clusterId, members);
	}

	const overlayEnabled = allPoints.length >= MIN_MAP_OUTLINE_POINTS;
	const rings = overlayEnabled
		? data.clusters.flatMap((cluster) => {
				const members = membersByCluster.get(cluster.id) ?? [];
				if (members.length < MIN_GROUP_OUTLINE_POINTS) return [];
				return [
					{
						id: cluster.id,
						label: cluster.label,
						color: colorFor(cluster.id),
						count: members.length,
						includesYou: placedMe?.clusterId === cluster.id,
						hull: padRing(convexHull(members), 5 + radius)
					}
				];
		  })
		: [];
	const separated = separateOverlappingRings(rings.map((ring) => ring.hull));
	const outlines = rings.map((ring, index) => ({
		id: ring.id,
		label: ring.label,
		color: ring.color,
		path: smoothClosedPath(separated[index] ?? ring.hull),
		count: ring.count,
		includesYou: ring.includesYou
	}));

	const crowd = placedMe ? [...placedPoints, placedMe] : placedPoints;
	const labels: PlacedClusterMapLabel[] = [];
	for (const cluster of data.clusters) {
		const members = membersByCluster.get(cluster.id) ?? [];
		if (members.length === 0) continue;
		labels.push(
			placeLabel(
				{
					id: cluster.id,
					label: cluster.label,
					color: colorFor(cluster.id)
				},
				members,
				crowd,
				radius,
				labels
			)
		);
	}

	return {
		viewBox: CLUSTER_MAP_VIEWBOX,
		width: CLUSTER_MAP_WIDTH,
		height: CLUSTER_MAP_HEIGHT,
		radius,
		points: placedPoints,
		me: placedMe,
		labels,
		outlines,
		you: placedMe ? placeYou(placedMe, radius) : null
	};
}

export function convexHull(
	points: readonly Pick<PlacedClusterMapPoint, 'cx' | 'cy'>[]
): Array<{ cx: number; cy: number }> {
	const unique = [...points]
		.map((point) => ({ cx: point.cx, cy: point.cy }))
		.sort((left, right) => left.cx - right.cx || left.cy - right.cy)
		.filter(
			(point, index, list) =>
				index === 0 || point.cx !== list[index - 1]?.cx || point.cy !== list[index - 1]?.cy
		);
	if (unique.length <= 2) return unique;

	const cross = (
		origin: { cx: number; cy: number },
		a: { cx: number; cy: number },
		b: { cx: number; cy: number }
	) => (a.cx - origin.cx) * (b.cy - origin.cy) - (a.cy - origin.cy) * (b.cx - origin.cx);

	const lower: Array<{ cx: number; cy: number }> = [];
	for (const point of unique) {
		while (
			lower.length >= 2 &&
			cross(lower[lower.length - 2]!, lower[lower.length - 1]!, point) <= 0
		) {
			lower.pop();
		}
		lower.push(point);
	}
	const upper: Array<{ cx: number; cy: number }> = [];
	for (let index = unique.length - 1; index >= 0; index -= 1) {
		const point = unique[index]!;
		while (
			upper.length >= 2 &&
			cross(upper[upper.length - 2]!, upper[upper.length - 1]!, point) <= 0
		) {
			upper.pop();
		}
		upper.push(point);
	}
	lower.pop();
	upper.pop();
	return lower.concat(upper);
}

export function separateOverlappingRings(
	rings: Array<Array<{ cx: number; cy: number }>>,
	gap = 1.5
): Array<Array<{ cx: number; cy: number }>> {
	const next = rings.map((ring) => ring.map((point) => ({ ...point })));
	for (let i = 0; i < next.length; i += 1) {
		for (let j = i + 1; j < next.length; j += 1) {
			const a = next[i]!;
			const b = next[j]!;
			if (!convexPolygonsOverlap(a, b)) continue;
			const ca = centroid(a);
			const cb = centroid(b);
			const dx = cb.cx - ca.cx;
			const dy = cb.cy - ca.cy;
			const length = Math.hypot(dx, dy);
			if (length < 1e-6) continue;
			const normal = { cx: dx / length, cy: dy / length };
			const mid = { cx: (ca.cx + cb.cx) / 2, cy: (ca.cy + cb.cy) / 2 };
			const clippedA = clipHalfPlane(a, mid, normal, -gap / 2);
			const clippedB = clipHalfPlane(b, mid, { cx: -normal.cx, cy: -normal.cy }, -gap / 2);
			if (clippedA.length >= 3) next[i] = clippedA;
			if (clippedB.length >= 3) next[j] = clippedB;
		}
	}
	return next;
}

function centroid(points: readonly { cx: number; cy: number }[]) {
	return {
		cx: points.reduce((sum, point) => sum + point.cx, 0) / points.length,
		cy: points.reduce((sum, point) => sum + point.cy, 0) / points.length
	};
}

function convexPolygonsOverlap(
	a: readonly { cx: number; cy: number }[],
	b: readonly { cx: number; cy: number }[]
) {
	if (a.length < 3 || b.length < 3) return false;
	return a.some((point) => pointInConvex(point, b)) || b.some((point) => pointInConvex(point, a));
}

function pointInConvex(
	point: { cx: number; cy: number },
	polygon: readonly { cx: number; cy: number }[]
) {
	let sign = 0;
	for (let index = 0; index < polygon.length; index += 1) {
		const current = polygon[index]!;
		const next = polygon[(index + 1) % polygon.length]!;
		const cross =
			(next.cx - current.cx) * (point.cy - current.cy) - (next.cy - current.cy) * (point.cx - current.cx);
		if (Math.abs(cross) < 1e-9) continue;
		const nextSign = Math.sign(cross);
		if (sign !== 0 && nextSign !== sign) return false;
		sign = nextSign;
	}
	return sign !== 0;
}

function clipHalfPlane(
	polygon: readonly { cx: number; cy: number }[],
	origin: { cx: number; cy: number },
	normal: { cx: number; cy: number },
	maxDot: number
) {
	const inside = (point: { cx: number; cy: number }) =>
		(point.cx - origin.cx) * normal.cx + (point.cy - origin.cy) * normal.cy <= maxDot + 1e-6;
	const intersect = (from: { cx: number; cy: number }, to: { cx: number; cy: number }) => {
		const fromDot = (from.cx - origin.cx) * normal.cx + (from.cy - origin.cy) * normal.cy;
		const toDot = (to.cx - origin.cx) * normal.cx + (to.cy - origin.cy) * normal.cy;
		const t = (maxDot - fromDot) / (toDot - fromDot || 1);
		return { cx: from.cx + (to.cx - from.cx) * t, cy: from.cy + (to.cy - from.cy) * t };
	};

	const output: Array<{ cx: number; cy: number }> = [];
	for (let index = 0; index < polygon.length; index += 1) {
		const current = polygon[index]!;
		const previous = polygon[(index + polygon.length - 1) % polygon.length]!;
		const currentIn = inside(current);
		const previousIn = inside(previous);
		if (currentIn) {
			if (!previousIn) output.push(intersect(previous, current));
			output.push(current);
		} else if (previousIn) {
			output.push(intersect(previous, current));
		}
	}
	return output;
}

function padRing(
	points: readonly { cx: number; cy: number }[],
	padding: number
): Array<{ cx: number; cy: number }> {
	if (points.length === 0) return [];
	if (points.length === 1) {
		const point = points[0]!;
		return [
			{ cx: point.cx + padding, cy: point.cy },
			{ cx: point.cx, cy: point.cy + padding },
			{ cx: point.cx - padding, cy: point.cy },
			{ cx: point.cx, cy: point.cy - padding }
		];
	}
	if (points.length === 2) {
		const [a, b] = points;
		const dx = b!.cx - a!.cx;
		const dy = b!.cy - a!.cy;
		const length = Math.hypot(dx, dy) || 1;
		const nx = (-dy / length) * padding;
		const ny = (dx / length) * padding;
		return [
			{ cx: a!.cx + nx, cy: a!.cy + ny },
			{ cx: b!.cx + nx, cy: b!.cy + ny },
			{ cx: b!.cx - nx, cy: b!.cy - ny },
			{ cx: a!.cx - nx, cy: a!.cy - ny }
		];
	}

	const origin = {
		cx: points.reduce((sum, point) => sum + point.cx, 0) / points.length,
		cy: points.reduce((sum, point) => sum + point.cy, 0) / points.length
	};
	return points.map((point) => {
		const dx = point.cx - origin.cx;
		const dy = point.cy - origin.cy;
		const length = Math.hypot(dx, dy) || 1;
		return { cx: point.cx + (dx / length) * padding, cy: point.cy + (dy / length) * padding };
	});
}

export function smoothClosedPath(points: readonly { cx: number; cy: number }[]): string {
	if (points.length === 0) return '';
	if (points.length < 3) {
		const point = points[0]!;
		return `M ${point.cx - 8} ${point.cy} a 8 8 0 1 0 16 0 a 8 8 0 1 0 -16 0`;
	}
	const n = points.length;
	const vertex = (index: number) => points[(index + n) % n]!;
	let path = `M ${vertex(0).cx} ${vertex(0).cy}`;
	for (let index = 0; index < n; index += 1) {
		const current = vertex(index);
		const next = vertex(index + 1);
		const previous = vertex(index - 1);
		const after = vertex(index + 2);
		const c1x = current.cx + (next.cx - previous.cx) / 10;
		const c1y = current.cy + (next.cy - previous.cy) / 10;
		const c2x = next.cx - (after.cx - current.cx) / 10;
		const c2y = next.cy - (after.cy - current.cy) / 10;
		path += ` C ${c1x} ${c1y} ${c2x} ${c2y} ${next.cx} ${next.cy}`;
	}
	return `${path} Z`;
}

function placeLabel(
	cluster: { id: string; label: string; color: string },
	members: readonly PlacedClusterMapPoint[],
	crowd: readonly PlacedClusterMapPoint[],
	radius: number,
	taken: readonly PlacedClusterMapLabel[]
): PlacedClusterMapLabel {
	const minX = Math.min(...members.map((point) => point.cx));
	const maxX = Math.max(...members.map((point) => point.cx));
	const minY = Math.min(...members.map((point) => point.cy));
	const maxY = Math.max(...members.map((point) => point.cy));
	const midX = (minX + maxX) / 2;
	const midY = (minY + maxY) / 2;
	const gap = Math.max(18, radius + 14);
	const candidates: Array<{ cx: number; cy: number; anchor: PlacedClusterMapLabel['anchor'] }> = [
		{ cx: midX, cy: minY - gap, anchor: 'middle' },
		{ cx: midX, cy: maxY + gap, anchor: 'middle' },
		{ cx: minX - gap, cy: midY, anchor: 'end' },
		{ cx: maxX + gap, cy: midY, anchor: 'start' },
		{ cx: minX - gap, cy: minY - gap, anchor: 'end' },
		{ cx: maxX + gap, cy: minY - gap, anchor: 'start' },
		{ cx: minX - gap, cy: maxY + gap, anchor: 'end' },
		{ cx: maxX + gap, cy: maxY + gap, anchor: 'start' }
	];

	let best = candidates[0]!;
	let bestScore = Number.NEGATIVE_INFINITY;
	for (const candidate of candidates) {
		const placed = clampLabel(candidate, cluster.label);
		const nearest = Math.min(
			...crowd.map((point) => Math.hypot(point.cx - placed.cx, point.cy - placed.cy))
		);
		const labelHit = taken.some(
			(label) => Math.hypot(label.cx - placed.cx, label.cy - placed.cy) < 36
		);
		const score = nearest + (labelHit ? -80 : 0) + Math.hypot(placed.cx, placed.cy) * 0.15;
		if (score > bestScore) {
			best = placed;
			bestScore = score;
		}
	}

	return {
		id: cluster.id,
		label: cluster.label,
		cx: best.cx,
		cy: best.cy,
		color: cluster.color,
		anchor: best.anchor
	};
}

function clampLabel(
	candidate: { cx: number; cy: number; anchor: PlacedClusterMapLabel['anchor'] },
	text: string
) {
	const width = Math.max(24, text.length * 6.2);
	const inset = 16;
	const left =
		candidate.anchor === 'start'
			? inset
			: candidate.anchor === 'end'
				? inset + width
				: inset + width / 2;
	const right =
		candidate.anchor === 'start'
			? inset + width
			: candidate.anchor === 'end'
				? inset
				: inset + width / 2;
	return {
		...candidate,
		cx: clamp(candidate.cx, -CLUSTER_MAP_WIDTH / 2 + left, CLUSTER_MAP_WIDTH / 2 - right),
		cy: clamp(candidate.cy, -CLUSTER_MAP_HEIGHT / 2 + inset, CLUSTER_MAP_HEIGHT / 2 - inset)
	};
}

function placeYou(me: PlacedClusterMapPoint, radius: number) {
	const inset = 16;
	const above = me.cy > -CLUSTER_MAP_HEIGHT / 2 + 28;
	const labelY = clamp(
		above ? me.cy - radius - 14 : me.cy + radius + 16,
		-CLUSTER_MAP_HEIGHT / 2 + inset,
		CLUSTER_MAP_HEIGHT / 2 - inset
	);
	return {
		cx: clamp(me.cx, -CLUSTER_MAP_WIDTH / 2 + inset, CLUSTER_MAP_WIDTH / 2 - inset),
		cy: me.cy,
		labelY,
		color: me.color
	};
}

function clamp(value: number, min: number, max: number) {
	return Math.min(max, Math.max(min, value));
}
