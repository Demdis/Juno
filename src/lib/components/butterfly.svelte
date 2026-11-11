<script lang="ts">
	import { onDestroy } from 'svelte';

	let {
		size = 240,
		motion = 'flutter',
		landingDuration = 900,
		touchdownFlap = false,
		touchdownFlapDelay = 350,
		label = 'Juno butterfly'
	}: {
		size?: number;
		motion?: 'takeoff' | 'flutter' | 'landing' | 'perched' | 'still';
		landingDuration?: number;
		touchdownFlap?: boolean;
		touchdownFlapDelay?: number;
		label?: string;
	} = $props();

	let leftWing: SVGGElement;
	let rightWing: SVGGElement;
	type WingMotion = 'takeoff' | 'flutter' | 'landing' | 'perched' | 'still';

	let animations: Animation[] = [];
	let activeMotion: WingMotion | undefined;
	let transitionGeneration = 0;
	let rateAnimationFrame: number | undefined;
	let flutterBaseRate = 3.35;

	const cancelAnimations = () => {
		if (rateAnimationFrame !== undefined) cancelAnimationFrame(rateAnimationFrame);
		rateAnimationFrame = undefined;
		for (const animation of animations) animation.cancel();
		animations = [];
	};

	const renderedScale = (wing: SVGGElement) => {
		const transform = getComputedStyle(wing).transform;
		if (transform === 'none') return 1;
		return Math.abs(new DOMMatrixReadOnly(transform).a);
	};

	const animateBoth = (keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
		animations = [leftWing.animate(keyframes, options), rightWing.animate(keyframes, options)];
		return animations;
	};

	const flightRate = (wingMotion: WingMotion) => {
		if (wingMotion === 'takeoff') return 0.62;
		if (wingMotion === 'landing') return 0.72;
		return flutterBaseRate;
	};

	const isFlightMotion = (wingMotion: WingMotion | undefined) =>
		wingMotion === 'takeoff' || wingMotion === 'flutter' || wingMotion === 'landing';

	function animateFlutterRate(generation: number) {
		const startedAt = performance.now();
		const update = (now: number) => {
			if (generation !== transitionGeneration || activeMotion !== 'flutter') return;
			const elapsed = now - startedAt;
			// Two slow, overlapping waves vary the cadence without producing abrupt tempo changes.
			const rate = Math.max(
				3.15,
				flutterBaseRate + Math.sin(elapsed / 760) * 0.18 + Math.sin(elapsed / 1730 + 1.4) * 0.08
			);
			for (const animation of animations) animation.updatePlaybackRate(rate);
			rateAnimationFrame = requestAnimationFrame(update);
		};
		rateAnimationFrame = requestAnimationFrame(update);
	}

	function rampFlightRate(targetRate: number, duration: number, generation: number) {
		if (rateAnimationFrame !== undefined) cancelAnimationFrame(rateAnimationFrame);
		const controlledAnimations = [...animations];
		const initialRates = controlledAnimations.map((animation) => animation.playbackRate);
		const startedAt = performance.now();
		const update = (now: number) => {
			if (generation !== transitionGeneration) return;
			const progress = Math.min(1, (now - startedAt) / duration);
			const eased = progress * progress * (3 - 2 * progress);
			controlledAnimations.forEach((animation, index) => {
				animation.updatePlaybackRate(
					initialRates[index] + (targetRate - initialRates[index]) * eased
				);
			});
			if (progress < 1) rateAnimationFrame = requestAnimationFrame(update);
			else if (activeMotion === 'flutter') animateFlutterRate(generation);
			else rateAnimationFrame = undefined;
		};
		rateAnimationFrame = requestAnimationFrame(update);
	}

	async function transitionWings(nextMotion: WingMotion) {
		const generation = ++transitionGeneration;

		if (
			activeMotion !== 'landing' &&
			nextMotion !== 'landing' &&
			isFlightMotion(activeMotion) &&
			isFlightMotion(nextMotion) &&
			animations.length > 0
		) {
			if (nextMotion === 'flutter') flutterBaseRate = 3.25 + Math.random() * 0.25;
			rampFlightRate(flightRate(nextMotion), 380, generation);
			activeMotion = nextMotion;
			return;
		}

		const currentScale = leftWing ? renderedScale(leftWing) : 1;
		const wasLanding = activeMotion === 'landing';
		const wasFlying = isFlightMotion(activeMotion);
		cancelAnimations();

		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || nextMotion === 'still') {
			activeMotion = nextMotion;
			return;
		}

		if (nextMotion === 'landing') {
			// One complete wingbeat occupies the actual final approach and ends open at touchdown.
			animateBoth(
				[
					{ transform: `scaleX(${currentScale})` },
					{
						transform: 'scaleX(1)',
						offset: 0.16,
						easing: 'cubic-bezier(0.4, 0, 0.6, 1)'
					},
					{
						transform: 'scaleX(0.34)',
						offset: 0.56,
						easing: 'cubic-bezier(0.4, 0, 0.6, 1)'
					},
					{ transform: 'scaleX(1)' }
				],
				{ duration: landingDuration, easing: 'linear', fill: 'forwards' }
			);
			activeMotion = nextMotion;
			return;
		}

		if (isFlightMotion(nextMotion)) {
			// Each flight gets a subtly different fast cadence, then continuously breathes around it.
			if (nextMotion === 'flutter') flutterBaseRate = 3.25 + Math.random() * 0.25;
			const flightAnimations = animateBoth(
				[
					{ transform: `scaleX(${currentScale})` },
					{ transform: 'scaleX(0.22)', offset: 0.48 },
					{ transform: 'scaleX(1)' }
				],
				{ duration: 900, easing: 'cubic-bezier(0.45, 0, 0.55, 1)', iterations: Infinity }
			);
			for (const animation of flightAnimations) animation.playbackRate = flightRate(nextMotion);
			activeMotion = nextMotion;
			if (nextMotion === 'flutter') animateFlutterRate(generation);
			return;
		}

		// Mark the resting mode before awaiting the final flap. A new click can interrupt this
		// finite settling animation and correctly start a fresh infinite flight cycle.
		activeMotion = nextMotion;

		// The actor may request one normal-speed wingbeat after reaching the anchor. It is a
		// distinct touchdown gesture and can never begin while the butterfly is still moving.
		const needsFallbackFlap = wasFlying && !wasLanding && touchdownFlap;
		const normalFlapDuration = 1100 / flutterBaseRate;
		const touchdownGestureDuration = touchdownFlapDelay + normalFlapDuration;
		if (needsFallbackFlap || currentScale < 0.98) {
			const settling = animateBoth(
				needsFallbackFlap
					? [
							{ transform: `scaleX(${currentScale})` },
							{
								transform: 'scaleX(1)',
								offset: Math.min(100, touchdownFlapDelay) / touchdownGestureDuration
							},
							{
								transform: 'scaleX(1)',
								offset: touchdownFlapDelay / touchdownGestureDuration
							},
							{
								transform: 'scaleX(0.22)',
								offset: (touchdownFlapDelay + normalFlapDuration * 0.48) / touchdownGestureDuration
							},
							{ transform: 'scaleX(1)' }
						]
					: [{ transform: `scaleX(${currentScale})` }, { transform: 'scaleX(1)' }],
				{
					duration: needsFallbackFlap ? touchdownGestureDuration : 300,
					easing: needsFallbackFlap
						? 'cubic-bezier(0.45, 0, 0.55, 1)'
						: 'cubic-bezier(0.16, 1, 0.3, 1)',
					fill: 'forwards'
				}
			);
			try {
				await Promise.all(settling.map((animation) => animation.finished));
			} catch {
				return;
			}
			if (generation !== transitionGeneration) return;
			cancelAnimations();
		}

		// Most of this cycle is deliberately still; the end contains one quiet double-flap.
		animateBoth(
			[
				{ transform: 'scaleX(1)', offset: 0 },
				{ transform: 'scaleX(1)', offset: 0.72 },
				{ transform: 'scaleX(0.34)', offset: 0.77 },
				{ transform: 'scaleX(1)', offset: 0.82 },
				{ transform: 'scaleX(0.62)', offset: 0.855 },
				{ transform: 'scaleX(1)', offset: 0.9 },
				{ transform: 'scaleX(1)', offset: 1 }
			],
			{ duration: 7200, easing: 'ease-in-out', iterations: Infinity }
		);
		activeMotion = nextMotion;
	}

	$effect(() => {
		void transitionWings(motion);
	});

	onDestroy(() => {
		transitionGeneration += 1;
		cancelAnimations();
	});
</script>

<div
	class:butterfly--flutter={isFlightMotion(motion)}
	class:butterfly--perched={motion === 'perched'}
	class="butterfly"
	data-motion={motion}
	style:width={`${size}px`}
	style:height={`${size * 0.6875}px`}
	role="img"
	aria-label={label}
>
	<svg viewBox="0 0 320 220" aria-hidden="true">
		<g bind:this={leftWing} class="wing wing--left">
			<path
				class="wing-plane wing-plane--upper-left"
				d="M143 103C119 84 88 54 60 42c-12-5-20 3-18 16 4 26 12 48 25 66 5 7 17 7 29 3l36-11c12-4 18-8 11-13Z"
			/>
			<path
				class="wing-plane wing-plane--lower-left"
				d="M139 119c-25 7-52 16-72 30-10 7-12 18-4 28 11 14 25 24 39 28 9 3 17-5 23-14l18-52c5-13 4-21-4-20Z"
			/>
		</g>

		<g bind:this={rightWing} class="wing wing--right">
			<g transform="translate(320 0) scale(-1 1)">
				<path
					class="wing-plane wing-plane--upper-right"
					d="M143 103C119 84 88 54 60 42c-12-5-20 3-18 16 4 26 12 48 25 66 5 7 17 7 29 3l36-11c12-4 18-8 11-13Z"
				/>
				<path
					class="wing-plane wing-plane--lower-right"
					d="M139 119c-25 7-52 16-72 30-10 7-12 18-4 28 11 14 25 24 39 28 9 3 17-5 23-14l18-52c5-13 4-21-4-20Z"
				/>
			</g>
		</g>

		<ellipse class="body-shape" cx="160" cy="130.5" rx="10" ry="62.5" />
	</svg>
</div>

<style>
	.butterfly {
		display: inline-block;
	}

	svg {
		display: block;
		overflow: visible;
		width: 100%;
		height: 100%;
	}

	.wing {
		transform-box: view-box;
	}

	.wing--left {
		transform-origin: 156px 112px;
	}

	.wing--right {
		transform-origin: 164px 112px;
	}

	.wing-plane {
		stroke: var(--demdis-black, #000000);
		stroke-linejoin: round;
		stroke-width: 8;
	}

	.wing-plane--upper-left {
		fill: var(--forum-orange, #ff5c3f);
	}

	.wing-plane--upper-right {
		fill: var(--demdis-yellow, #ffda24);
	}

	.wing-plane--lower-left {
		fill: var(--juno-purple-light, #c1caff);
	}

	.wing-plane--lower-right {
		fill: var(--institut-teal, #569fa9);
	}

	.body-shape {
		fill: var(--demdis-black, #000000);
		transform: scaleX(1.25);
		transform-origin: center;
	}
</style>
