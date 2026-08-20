import { describe, expect, it } from 'vitest';
import {
	clusterColor,
	clusterDotRadius,
	convexHull,
	layoutClusterMap,
	separateOverlappingRings,
	type ClusterMapData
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

	it('clips overlapping hulls so they only touch', () => {
		const left = [
			{ cx: 0, cy: 0 },
			{ cx: 2, cy: 0 },
			{ cx: 2, cy: 2 },
			{ cx: 0, cy: 2 }
		];
		const right = [
			{ cx: 1, cy: 0 },
			{ cx: 3, cy: 0 },
			{ cx: 3, cy: 2 },
			{ cx: 1, cy: 2 }
		];
		const [a, b] = separateOverlappingRings([left, right]);
		expect(a?.some((point) => point.cx > 1.6)).toBe(false);
		expect(b?.some((point) => point.cx < 1.4)).toBe(false);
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

	it('assigns stable palette colors by cluster order', () => {
		expect(clusterColor(0)).toBe('var(--color-chart-1)');
		expect(clusterColor(5)).toBe('var(--color-chart-1)');
		const layout = layoutClusterMap(threeGroups);
		expect(layout?.labels[0]?.color).toBe('var(--color-chart-1)');
		expect(layout?.me?.color).toBe('var(--color-chart-2)');
	});
});
