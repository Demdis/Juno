<script lang="ts">
	import { asset } from '$app/paths';
</script>

<div
	class="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-[clamp(240px,28vw,440px)] overflow-hidden bg-brand-forest"
	aria-hidden="true"
>
	<div class="absolute inset-0 bg-background"></div>
	<picture>
		<source srcset={asset('/landscapes/meadow-hills-wide.avif')} type="image/avif" />
		<source srcset={asset('/landscapes/meadow-hills-wide.webp')} type="image/webp" />
		<img
			class="absolute inset-0 h-full w-full object-cover object-center dark:brightness-60 dark:saturate-75"
			src={asset('/landscapes/meadow-hills-wide.webp')}
			alt=""
		/>
	</picture>
	<div class="hills-wash absolute inset-0"></div>
</div>

<style>
	.hills-wash {
		background: linear-gradient(to bottom, transparent 20%, var(--brand-forest) 90%);
	}
</style>
