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
	outlinePath: string;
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

export function formatClusterLabel(
	cluster: Pick<ClusterMapCluster, 'id' | 'label'>,
	formatDefault: (id: string) => string
): string {
	const generatedLabel = /^Group (.+)$/.exec(cluster.label);
	return generatedLabel ? formatDefault(generatedLabel[1]!) : cluster.label;
}

const MIN_MAP_OUTLINE_POINTS = 20;
const MIN_GROUP_OUTLINE_POINTS = 6;

export const CLUSTER_MAP_WIDTH = 400;
export const CLUSTER_MAP_HEIGHT = 300;
export const CLUSTER_MAP_VIEWBOX = `-${CLUSTER_MAP_WIDTH / 2} -${CLUSTER_MAP_HEIGHT / 2} ${CLUSTER_MAP_WIDTH} ${CLUSTER_MAP_HEIGHT}`;

// Group colors in assignment order. Analysis makes at most four groups, so yellow, which is
// hard to see on the light background, is only a fallback.
const CLUSTER_COLORS = [
	'var(--juno-purple)',
	'var(--demdis-black)',
	'var(--institut-teal)',
	'var(--forum-orange)',
	'var(--demdis-yellow)'
] as const;

export function clusterDotRadius(pointCount: number): number {
	return Math.min(6.5, Math.max(2.2, 45 / Math.sqrt(Math.max(pointCount, 1))));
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
	const territoryPoints = placedMe ? [...placedPoints, placedMe] : placedPoints;
	const territories = overlayEnabled
		? buildClusterTerritories(
				territoryPoints,
				data.clusters.map((cluster) => cluster.id)
			)
		: null;
	const outlines = overlayEnabled
		? data.clusters.flatMap((cluster) => {
				const members = membersByCluster.get(cluster.id) ?? [];
				const path = territories?.paths.get(cluster.id) ?? '';
				const outlinePath = territories?.outlinePaths.get(cluster.id) ?? '';
				if (members.length < MIN_GROUP_OUTLINE_POINTS || !path) return [];
				return [
					{
						id: cluster.id,
						label: cluster.label,
						color: colorFor(cluster.id),
						path,
						outlinePath,
						count: members.length,
						includesYou: placedMe?.clusterId === cluster.id
					}
				];
			})
		: [];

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

export function buildClusterTerritories(
	points: readonly Pick<PlacedClusterMapPoint, 'cx' | 'cy' | 'clusterId'>[],
	clusterIds: readonly string[],
	cellSize = 1,
	reach = 18
): {
	paths: Map<string, string>;
	outlinePaths: Map<string, string>;
	ownerAt: (cx: number, cy: number) => string | null;
} {
	const columns = Math.ceil(CLUSTER_MAP_WIDTH / cellSize);
	const rows = Math.ceil(CLUSTER_MAP_HEIGHT / cellSize);
	const size = columns * rows;
	const owners = new Int16Array(size);
	owners.fill(-1);
	const distances = new Int16Array(size);
	distances.fill(32767);
	const seedOwners = new Int16Array(size);
	seedOwners.fill(-1);
	const clusterIndex = new Map(clusterIds.map((id, index) => [id, index]));
	const queue: number[] = [];
	let hasCollision = false;

	for (const point of points) {
		const owner = clusterIndex.get(point.clusterId);
		if (owner === undefined) continue;
		const x = clamp(Math.floor((point.cx + CLUSTER_MAP_WIDTH / 2) / cellSize), 0, columns - 1);
		const y = clamp(Math.floor((point.cy + CLUSTER_MAP_HEIGHT / 2) / cellSize), 0, rows - 1);
		const cell = y * columns + x;
		if (distances[cell] === 0 && owners[cell] !== owner) {
			hasCollision = true;
			continue;
		}
		owners[cell] = owner;
		seedOwners[cell] = owner;
		distances[cell] = 0;
		queue.push(cell);
	}

	if (hasCollision && cellSize > 0.25) {
		return buildClusterTerritories(points, clusterIds, cellSize / 2, reach);
	}

	const maxDistance = Math.ceil((reach / cellSize) * 10);
	const buckets = Array.from({ length: maxDistance + 1 }, () => [] as number[]);
	buckets[0]!.push(...queue);
	for (let distance = 0; distance <= maxDistance; distance += 1) {
		const bucket = buckets[distance]!;
		for (let cursor = 0; cursor < bucket.length; cursor += 1) {
			const cell = bucket[cursor]!;
			if (distances[cell] !== distance) continue;
			const x = cell % columns;
			const y = Math.floor(cell / columns);
			const neighbors: Array<[number, number]> = [
				[x > 0 ? cell - 1 : -1, 10],
				[x + 1 < columns ? cell + 1 : -1, 10],
				[y > 0 ? cell - columns : -1, 10],
				[y + 1 < rows ? cell + columns : -1, 10],
				[x > 0 && y > 0 ? cell - columns - 1 : -1, 14],
				[x + 1 < columns && y > 0 ? cell - columns + 1 : -1, 14],
				[x > 0 && y + 1 < rows ? cell + columns - 1 : -1, 14],
				[x + 1 < columns && y + 1 < rows ? cell + columns + 1 : -1, 14]
			];
			for (const [neighbor, cost] of neighbors) {
				if (neighbor < 0) continue;
				const nextDistance = distance + cost;
				if (nextDistance > maxDistance) continue;
				if (
					nextDistance < distances[neighbor]! ||
					(nextDistance === distances[neighbor]! && owners[cell]! < owners[neighbor]!)
				) {
					distances[neighbor] = nextDistance;
					owners[neighbor] = owners[cell]!;
					buckets[nextDistance]!.push(neighbor);
				}
			}
		}
	}

	for (let pass = 0; pass < 4; pass += 1) {
		const next = new Int16Array(owners);
		for (let y = 1; y < rows - 1; y += 1) {
			for (let x = 1; x < columns - 1; x += 1) {
				const cell = y * columns + x;
				if (seedOwners[cell]! >= 0) continue;
				const counts = new Int16Array(clusterIds.length + 1);
				for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
					for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
						const owner = owners[(y + offsetY) * columns + x + offsetX]!;
						counts[owner >= 0 ? owner : clusterIds.length]! += 1;
					}
				}
				const current = owners[cell]! >= 0 ? owners[cell]! : clusterIds.length;
				let winner = current;
				for (let candidate = 0; candidate < counts.length; candidate += 1) {
					if (counts[candidate]! > counts[winner]!) winner = candidate;
				}
				next[cell] = winner === clusterIds.length ? -1 : winner;
			}
		}
		owners.set(next);
	}
	const exterior = new Uint8Array(size);
	const outsideQueue: number[] = [];
	for (let x = 0; x < columns; x += 1) {
		for (const cell of [x, (rows - 1) * columns + x]) {
			if (owners[cell]! < 0 && !exterior[cell]) {
				exterior[cell] = 1;
				outsideQueue.push(cell);
			}
		}
	}
	for (let y = 0; y < rows; y += 1) {
		for (const cell of [y * columns, y * columns + columns - 1]) {
			if (owners[cell]! < 0 && !exterior[cell]) {
				exterior[cell] = 1;
				outsideQueue.push(cell);
			}
		}
	}
	for (let cursor = 0; cursor < outsideQueue.length; cursor += 1) {
		const cell = outsideQueue[cursor]!;
		const x = cell % columns;
		const y = Math.floor(cell / columns);
		for (const neighbor of [
			x > 0 ? cell - 1 : -1,
			x + 1 < columns ? cell + 1 : -1,
			y > 0 ? cell - columns : -1,
			y + 1 < rows ? cell + columns : -1
		]) {
			if (neighbor >= 0 && owners[neighbor]! < 0 && !exterior[neighbor]) {
				exterior[neighbor] = 1;
				outsideQueue.push(neighbor);
			}
		}
	}
	const holeVisited = new Uint8Array(size);
	for (let cell = 0; cell < size; cell += 1) {
		if (owners[cell]! >= 0 || exterior[cell] || holeVisited[cell]) continue;
		const hole: number[] = [];
		const pending = [cell];
		const bordering = new Int32Array(clusterIds.length);
		holeVisited[cell] = 1;
		for (let cursor = 0; cursor < pending.length; cursor += 1) {
			const current = pending[cursor]!;
			hole.push(current);
			const x = current % columns;
			const y = Math.floor(current / columns);
			for (const neighbor of [
				x > 0 ? current - 1 : -1,
				x + 1 < columns ? current + 1 : -1,
				y > 0 ? current - columns : -1,
				y + 1 < rows ? current + columns : -1
			]) {
				if (neighbor < 0) continue;
				const owner = owners[neighbor]!;
				if (owner >= 0) bordering[owner]! += 1;
				else if (!exterior[neighbor] && !holeVisited[neighbor]) {
					holeVisited[neighbor] = 1;
					pending.push(neighbor);
				}
			}
		}
		let winner = 0;
		for (let candidate = 1; candidate < bordering.length; candidate += 1) {
			if (bordering[candidate]! > bordering[winner]!) winner = candidate;
		}
		for (const holeCell of hole) owners[holeCell] = winner;
	}
	for (let cell = 0; cell < size; cell += 1) {
		distances[cell] = owners[cell]! >= 0 ? 0 : 32767;
	}

	const commands = clusterIds.map(() => [] as string[]);
	for (let y = 0; y < rows; y += 1) {
		let x = 0;
		while (x < columns) {
			const owner = owners[y * columns + x]!;
			if (owner < 0 || distances[y * columns + x]! > maxDistance) {
				x += 1;
				continue;
			}
			const start = x;
			x += 1;
			while (
				x < columns &&
				owners[y * columns + x] === owner &&
				distances[y * columns + x]! <= maxDistance
			) {
				x += 1;
			}
			const left = -CLUSTER_MAP_WIDTH / 2 + start * cellSize;
			const top = -CLUSTER_MAP_HEIGHT / 2 + y * cellSize;
			commands[owner]?.push(
				`M ${left} ${top} h ${(x - start) * cellSize} v ${cellSize} h ${-(x - start) * cellSize} Z`
			);
		}
	}

	const ownerAt = (cx: number, cy: number) => {
		const x = Math.floor((cx + CLUSTER_MAP_WIDTH / 2) / cellSize);
		const y = Math.floor((cy + CLUSTER_MAP_HEIGHT / 2) / cellSize);
		if (x < 0 || x >= columns || y < 0 || y >= rows) return null;
		const cell = y * columns + x;
		const owner = owners[cell]!;
		return owner >= 0 && distances[cell]! <= maxDistance ? (clusterIds[owner] ?? null) : null;
	};

	return {
		paths: new Map(clusterIds.map((id, index) => [id, commands[index]?.join(' ') ?? ''])),
		outlinePaths: new Map(clusterIds.map((id, index) => [id, commands[index]?.join(' ') ?? ''])),
		ownerAt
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
