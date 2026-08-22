<script lang="ts">
	import { animate } from 'animejs';
	import { Button } from '$lib/components/ui/button';
	import CapsuleLoader from './capsule-loader.svelte';

	let {
		loading = false,
		waiting = false,
		label,
		loadingLabel,
		loaderMode = 'animate',
		disabled = false,
		onclick
	}: {
		loading?: boolean;
		waiting?: boolean;
		label: string;
		loadingLabel: string;
		loaderMode?: 'animate' | 'start' | 'end';
		disabled?: boolean;
		onclick?: () => void;
	} = $props();

	function morph(node: HTMLElement, showLoader: boolean) {
		const labelNode = node.querySelector<HTMLElement>('[data-label]');
		const loaderNode = node.querySelector<HTMLElement>('[data-loader]');
		if (!labelNode || !loaderNode) return;

		let active = showLoader;
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const animations: Array<ReturnType<typeof animate>> = [];

		const apply = (animateChange: boolean) => {
			for (const current of animations) current.pause();
			animations.length = 0;
			const duration = reduced || !animateChange ? 0 : 320;
			animations.push(
				animate(labelNode, {
					opacity: active ? 0 : 1,
					translateY: active ? 6 : 0,
					scale: active ? 0.98 : 1,
					duration,
					ease: 'outCubic',
					composition: 'replace'
				}),
				animate(loaderNode, {
					opacity: active ? 1 : 0,
					translateY: active ? 0 : -6,
					scale: active ? 1 : 0.98,
					duration,
					ease: 'outCubic',
					composition: 'replace'
				})
			);
		};

		apply(false);

		return {
			update(nextShowLoader: boolean) {
				active = nextShowLoader;
				apply(true);
			},
			destroy() {
				for (const current of animations) current.pause();
			}
		};
	}
</script>

<Button
	type="button"
	variant="outline"
	size="sm"
	class={waiting ? 'disabled:opacity-100' : undefined}
	{disabled}
	aria-busy={loading}
	aria-label={loading ? loadingLabel : undefined}
	{onclick}
>
	<span class="ai-summary-face" use:morph={waiting}>
		<span class="ai-summary-label" data-label>{label}</span>
		<span class="ai-summary-loader" data-loader>
			<CapsuleLoader mode={loaderMode} />
		</span>
	</span>
</Button>

<style>
	.ai-summary-face {
		position: relative;
		display: inline-flex;
		align-items: center;
		justify-content: center;
	}

	.ai-summary-label {
		white-space: nowrap;
	}

	.ai-summary-loader {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		opacity: 0;
	}
</style>
