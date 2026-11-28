<script lang="ts">
	import { animate } from 'animejs';

	let {
		mode = 'animate'
	}: {
		mode?: 'animate' | 'start' | 'end';
	} = $props();

	function innerTravel(node: HTMLElement) {
		const parent = node.parentElement;
		if (!parent) return 0;
		const styles = getComputedStyle(parent);
		const padding = Number.parseFloat(styles.paddingLeft) + Number.parseFloat(styles.paddingRight);
		return Math.max(0, parent.clientWidth - padding - node.offsetWidth);
	}

	function shuttle(node: HTMLElement, currentMode: typeof mode) {
		let animation: ReturnType<typeof animate> | undefined;
		let activeMode = currentMode;
		const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

		const apply = () => {
			animation?.revert();
			const distance = innerTravel(node);
			node.style.transform = `translateX(${activeMode === 'end' ? distance : 0}px)`;
			if (activeMode !== 'animate' || reduced || distance === 0) return;
			animation = animate(node, {
				translateX: [0, distance],
				loop: true,
				alternate: true,
				duration: 880,
				ease: 'inOutCubic'
			});
		};

		apply();
		const observer = new ResizeObserver(apply);
		if (node.parentElement) observer.observe(node.parentElement);

		return {
			update(nextMode: typeof mode) {
				activeMode = nextMode;
				apply();
			},
			destroy() {
				animation?.revert();
				observer.disconnect();
			}
		};
	}
</script>

<span class="capsule-loader" aria-hidden="true">
	<span class="capsule-loader-track">
		<span class="capsule-loader-bar" use:shuttle={mode}></span>
	</span>
</span>

<style>
	.capsule-loader {
		display: flex;
		width: 100%;
		align-items: center;
	}

	.capsule-loader-track {
		display: block;
		box-sizing: border-box;
		width: 100%;
		height: 0.55rem;
		padding: 0.125rem;
		overflow: hidden;
		border-radius: 999px;
		background: linear-gradient(180deg, rgb(255 255 255 / 14%), transparent 42%), #171717;
		box-shadow:
			inset 0 1px 1px rgb(255 255 255 / 16%),
			inset 0 -1px 2px rgb(0 0 0 / 35%);
	}

	.capsule-loader-bar {
		display: block;
		width: 1.35rem;
		height: 100%;
		border-radius: inherit;
		background: linear-gradient(180deg, #fff 0%, #f3f3f3 55%, #e7e7e7 100%);
		box-shadow:
			0 0 0 0.5px rgb(255 255 255 / 40%),
			0 1px 1px rgb(0 0 0 / 18%);
		will-change: transform;
	}
</style>
