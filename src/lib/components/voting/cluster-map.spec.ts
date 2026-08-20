import { describe, expect, it } from 'vitest';
import misinformationMap from './fixtures/misinformation-cluster-map.json';
import {
	buildClusterTerritories,
	clusterColor,
	clusterDotRadius,
	convexHull,
	formatClusterLabel,
	layoutClusterMap,
	type ClusterMapData,
	type ClusterMapPoint
} from './cluster-map';

const threeGroups: ClusterMapData = {
	clusters: [
		{ id: 'A', label: 'Group A', centerX: -0.6, centerY: 0.4 },
		{ id: 'B', label: 'Group B', centerX: 0.7, centerY: 0.2 },
		{ id: 'C', label: 'Group C', centerX: 0.1, centerY: -0.7 }
	],
	points: [
		{ clusterId: 'A', x: -0.55, y: 0.38 },
		{ clusterId: 'B', x: 0.72, y: 0.18 },
		{ clusterId: 'C', x: 0.08, y: -0.66 }
	],
	me: { clusterId: 'B', x: 0.61, y: 0.27 }
};

describe('formatClusterLabel', () => {
	it('localizes generated labels while preserving custom labels', () => {
		expect(formatClusterLabel({ id: 'A', label: 'Group A' }, (id) => `Skupina ${id}`)).toBe(
			'Skupina A'
		);
		expect(
			formatClusterLabel({ id: 'cluster_42', label: 'Group B' }, (id) => `Skupina ${id}`)
		).toBe('Skupina B');
		expect(formatClusterLabel({ id: 'A', label: 'Urbanists' }, (id) => `Skupina ${id}`)).toBe(
			'Urbanists'
		);
	});
});

describe('layoutClusterMap', () => {
	it('returns null when there are no points', () => {
		expect(layoutClusterMap({ clusters: threeGroups.clusters, points: [] })).toBeNull();
	});

	it('places points around a centered origin and marks you', () => {
		const layout = layoutClusterMap(threeGroups);
		expect(layout).not.toBeNull();
		expect(layout?.points).toHaveLength(3);
		expect(layout?.me?.clusterId).toBe('B');
		expect(layout?.me?.cx).toBeGreaterThan(0);
		expect(layout?.me?.cy).toBeLessThan(0);
		expect(layout?.labels.map((label) => label.id)).toEqual(['A', 'B', 'C']);
	});

	it('shrinks dots as the crowd grows', () => {
		expect(clusterDotRadius(10)).toBeGreaterThan(clusterDotRadius(100));
		expect(clusterDotRadius(100)).toBeGreaterThan(clusterDotRadius(5000));
	});

	it('keeps labels and you inside the plot', () => {
		const layout = layoutClusterMap(threeGroups);
		const insetX = 200;
		const insetY = 150;
		for (const label of layout?.labels ?? []) {
			expect(Math.abs(label.cx)).toBeLessThanOrEqual(insetX);
			expect(Math.abs(label.cy)).toBeLessThanOrEqual(insetY);
		}
		expect(layout?.you).not.toBeNull();
		expect(Math.abs(layout!.you!.cx)).toBeLessThanOrEqual(insetX);
		expect(Math.abs(layout!.you!.labelY)).toBeLessThanOrEqual(insetY);
	});

	it('skips overlay when the crowd is small', () => {
		expect(layoutClusterMap(threeGroups)?.outlines).toEqual([]);
	});

	it('outlines each k-means group with a padded hull', () => {
		const points: ClusterMapPoint[] = [];
		for (let index = 0; index < 12; index += 1) {
			points.push(
				{ clusterId: 'A', x: -0.5 + index * 0.02, y: 0.3 + (index % 3) * 0.04 },
				{ clusterId: 'B', x: 0.45 + index * 0.02, y: 0.15 + (index % 3) * 0.04 },
				{ clusterId: 'C', x: -0.05 + index * 0.02, y: -0.55 + (index % 3) * 0.04 }
			);
		}
		const layout = layoutClusterMap({ clusters: threeGroups.clusters, points });
		expect(layout?.outlines.map((outline) => outline.id)).toEqual(['A', 'B', 'C']);
		for (const outline of layout?.outlines ?? []) {
			expect(outline.path.startsWith('M ')).toBe(true);
			expect(outline.path.endsWith(' Z')).toBe(true);
		}
	});

	it('builds a convex hull', () => {
		const hull = convexHull([
			{ cx: 0, cy: 0 },
			{ cx: 2, cy: 0 },
			{ cx: 2, cy: 2 },
			{ cx: 0, cy: 2 },
			{ cx: 1, cy: 1 }
		]);
		expect(hull).toHaveLength(4);
	});

	it('assigns every real misinformation point exclusively to its own territory', () => {
		const data = misinformationMap as ClusterMapData;
		const layout = layoutClusterMap(data)!;
		expect(layout.points).toHaveLength(913);
		const territories = buildClusterTerritories(
			layout.points,
			data.clusters.map((cluster) => cluster.id)
		);

		for (const point of layout.points) {
			expect(territories.ownerAt(point.cx, point.cy)).toBe(point.clusterId);
		}
		expect([...territories.paths.values()].every(Boolean)).toBe(true);
	});

	it('assigns stable palette colors by cluster order', () => {
		expect(clusterColor(0)).toBe('var(--color-chart-1)');
		expect(clusterColor(5)).toBe('var(--color-chart-1)');
		const layout = layoutClusterMap(threeGroups);
		expect(layout?.labels[0]?.color).toBe('var(--color-chart-1)');
		expect(layout?.me?.color).toBe('var(--color-chart-2)');
	});
});
