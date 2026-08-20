import { describe, expect, it } from 'vitest';
import { clusterColor, clusterDotRadius, layoutClusterMap, type ClusterMapData } from './cluster-map';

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

	it('assigns stable palette colors by cluster order', () => {
		expect(clusterColor(0)).toBe('var(--color-chart-1)');
		expect(clusterColor(5)).toBe('var(--color-chart-1)');
		const layout = layoutClusterMap(threeGroups);
		expect(layout?.labels[0]?.color).toBe('var(--color-chart-1)');
		expect(layout?.me?.color).toBe('var(--color-chart-2)');
	});
});
