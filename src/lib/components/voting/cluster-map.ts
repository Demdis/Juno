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
};

export type ClusterMapLayout = {
	viewBox: string;
	width: number;
	height: number;
	radius: number;
	points: PlacedClusterMapPoint[];
	me: PlacedClusterMapPoint | null;
	labels: PlacedClusterMapLabel[];
	youLabelAbove: boolean;
};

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
	const collisionSource = placedMe ? [...placedPoints, placedMe] : placedPoints;
	const labels = data.clusters.map((cluster) => {
		const position = pushLabel(cluster, collisionSource, scaleX, scaleY, radius);
		return {
			id: cluster.id,
			label: cluster.label,
			cx: position.cx,
			cy: position.cy,
			color: colorFor(cluster.id)
		};
	});

	return {
		viewBox: CLUSTER_MAP_VIEWBOX,
		width: CLUSTER_MAP_WIDTH,
		height: CLUSTER_MAP_HEIGHT,
		radius,
		points: placedPoints,
		me: placedMe,
		labels,
		youLabelAbove: placedMe ? placedMe.cy > -CLUSTER_MAP_HEIGHT / 6 : true
	};
}

function pushLabel(
	cluster: ClusterMapCluster,
	points: readonly PlacedClusterMapPoint[],
	scaleX: number,
	scaleY: number,
	radius: number
): { cx: number; cy: number } {
	let x = cluster.centerX;
	let y = cluster.centerY;
	const threshold = 100 / Math.log2(Math.max(radius, 2.1));
	const maxX = CLUSTER_MAP_WIDTH / 2.3;
	const maxY = CLUSTER_MAP_HEIGHT / 2.3;

	for (let step = 0; step < 80; step += 1) {
		const cx = x * scaleX;
		const cy = -y * scaleY;
		const colliding = points.some((point) => Math.hypot(point.cx - cx, point.cy - cy) < threshold);
		if (!colliding || Math.abs(cx) >= maxX || Math.abs(cy) >= maxY) {
			return { cx, cy };
		}
		x *= 1.01;
		y *= 1.01;
	}

	return { cx: x * scaleX, cy: -y * scaleY };
}
