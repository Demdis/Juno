<script lang="ts">
	import { blobPath, createBlobatar, superellipsePath } from '$lib/avatar/blobatar';

	let { seed, class: className }: { seed: string; class?: string } = $props();
	const avatar = $derived(createBlobatar(seed));
	const bodyPath = $derived(
		avatar.shape === 'organic' || avatar.shape === 'cloud'
			? blobPath(avatar.body)
			: superellipsePath(avatar.body)
	);
</script>

<svg
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 100 100"
	data-slot="blob-avatar"
	class={className}
	aria-hidden="true"
	focusable="false"
>
	<g transform="translate(50 50) scale(1.34) translate(-50 -50)">
		<g fill={avatar.headColor}>
			{#each avatar.petals as petal (`${petal.cx}-${petal.cy}`)}
				<circle
					cx={Math.round(petal.cx * 100) / 100}
					cy={Math.round(petal.cy * 100) / 100}
					r={Math.round(petal.r * 100) / 100}
				/>
			{/each}
			<path d={bodyPath} />
		</g>
		<g fill={avatar.eyeColor}>
			{#each avatar.eyes as eye (eye.cx)}
				<path d={superellipsePath(eye)} />
			{/each}
		</g>
	</g>
</svg>
