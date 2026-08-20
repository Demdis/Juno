<script module lang="ts">
	import type { ScenarioDefinition } from '../types';

	export const scenario = {
		id: 'cluster-map',
		title: 'Cluster map',
		group: 'Voting',
		description: 'Participant scatter map at realistic densities.',
		states: [
			{ id: 'misinformation', label: 'Misinformation · 913 people' },
			{ id: '10-two', label: '10 · 2 groups' },
			{ id: '10-three', label: '10 · 3 groups' },
			{ id: '10-three-you', label: '10 · 3 groups · you' },
			{ id: '100-two', label: '100 · 2 groups' },
			{ id: '100-three', label: '100 · 3 groups' },
			{ id: '100-three-you', label: '100 · 3 groups · you' },
			{ id: '5000-two', label: '5,000 · 2 groups' },
			{ id: '5000-three', label: '5,000 · 3 groups' },
			{ id: '5000-three-you', label: '5,000 · 3 groups · you' }
		]
	} satisfies ScenarioDefinition;
</script>

<script lang="ts">
	import ClusterMap from '$lib/components/voting/cluster-map.svelte';
	import type {
		ClusterMapCluster,
		ClusterMapData,
		ClusterMapPoint
	} from '$lib/components/voting/cluster-map';
	import misinformationMap from '$lib/components/voting/fixtures/misinformation-cluster-map.json';

	let { state }: { state: string } = $props();

	const twoClusters: ClusterMapCluster[] = [
		{ id: 'A', label: 'Group A', centerX: -0.55, centerY: 0.18 },
		{ id: 'B', label: 'Group B', centerX: 0.58, centerY: -0.14 }
	];
	const threeClusters: ClusterMapCluster[] = [
		{ id: 'A', label: 'Group A', centerX: -0.62, centerY: 0.41 },
		{ id: 'B', label: 'Group B', centerX: 0.71, centerY: 0.18 },
		{ id: 'C', label: 'Group C', centerX: 0.08, centerY: -0.68 }
	];

	function mulberry32(seed: number) {
		let t = seed >>> 0;
		return () => {
			t += 0x6d2b79f5;
			let r = Math.imul(t ^ (t >>> 15), 1 | t);
			r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
			return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
		};
	}

	function gaussian(random: () => number) {
		const u = Math.max(random(), 1e-9);
		const v = random();
		return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
	}

	function splitCounts(total: number, groups: number): number[] {
		const base = Math.floor(total / groups);
		const extra = total % groups;
		return Array.from({ length: groups }, (_, index) => base + (index < extra ? 1 : 0));
	}

	function cloud(
		clusterId: string,
		centerX: number,
		centerY: number,
		count: number,
		spreadX: number,
		spreadY: number,
		random: () => number
	): ClusterMapPoint[] {
		return Array.from({ length: count }, () => ({
			clusterId,
			x: centerX + gaussian(random) * spreadX,
			y: centerY + gaussian(random) * spreadY
		}));
	}

	function fixture(size: 10 | 100 | 5000, groups: 2 | 3, withYou: boolean) {
		const clusters = groups === 2 ? twoClusters : threeClusters;
		const random = mulberry32(size * 97 + groups * 13 + (withYou ? 3 : 0));
		const remaining = withYou ? size - 1 : size;
		const counts = splitCounts(remaining, groups);
		const spread = groups === 2 ? 0.2 : 0.16;
		const points = clusters.flatMap((cluster, index) =>
			cloud(
				cluster.id,
				cluster.centerX,
				cluster.centerY,
				counts[index] ?? 0,
				spread * (0.9 + index * 0.08),
				spread * (0.75 + (index % 2) * 0.12),
				random
			)
		);
		const host = clusters[1] ?? clusters[0];
		const me = withYou
			? {
					clusterId: host.id,
					x: host.centerX + gaussian(random) * spread * 0.4,
					y: host.centerY + gaussian(random) * spread * 0.4
				}
			: null;
		return { clusters, points, me };
	}

	const map = $derived.by(() => {
		if (state === 'misinformation') return misinformationMap as ClusterMapData;
		if (state === '10-two') return fixture(10, 2, false);
		if (state === '10-three') return fixture(10, 3, false);
		if (state === '10-three-you') return fixture(10, 3, true);
		if (state === '100-two') return fixture(100, 2, false);
		if (state === '100-three') return fixture(100, 3, false);
		if (state === '100-three-you') return fixture(100, 3, true);
		if (state === '5000-two') return fixture(5000, 2, false);
		if (state === '5000-three') return fixture(5000, 3, false);
		return fixture(5000, 3, true);
	});
</script>

<div class="flex h-full items-center justify-center p-6">
	<ClusterMap clusters={map.clusters} points={map.points} me={map.me} />
</div>
