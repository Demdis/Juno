<script lang="ts">
	import { dev } from '$app/environment';
	import { onMount } from 'svelte';
	import Butterfly from './butterfly.svelte';
	import {
		calculateFlightDuration,
		createFigureEightPath,
		createNaturalFlightPath,
		type FlightPoint,
		type FlightPosition
	} from './butterfly-flight-path';

	export type ButterflyRoutine = 'flap' | 'figure-eight';
	export interface ButterflyEntry {
		from: 'left' | 'right' | 'top' | 'random';
		delayMs?: number;
	}

	let {
		selector = '[data-butterfly-anchor]',
		anchorRoot,
		size = 76,
		cycleMs = null,
		flightMs = 900,
		maxFlightSpeed = 250,
		interactive = false,
		entry,
		showPath = false,
		landingLoopChance = 0.22,
		actionLabel = 'Make butterfly flutter',
		onarrive,
		onroutine
	}: {
		selector?: string;
		anchorRoot?: ParentNode;
		size?: number;
		cycleMs?: number | null;
		flightMs?: number;
		maxFlightSpeed?: number;
		interactive?: boolean;
		entry?: ButterflyEntry;
		showPath?: boolean;
		landingLoopChance?: number;
		actionLabel?: string;
		onarrive?: (anchor: string) => void;
		onroutine?: (routine: ButterflyRoutine) => void;
	} = $props();

	let flyer: HTMLButtonElement;
	let visible = $state(false);
	let perched = $state(true);
	let previewPath = $state<FlightPoint[]>([]);
	let viewportX = $state(0);
	let viewportY = $state(0);
	let flightMotion = $state<'takeoff' | 'flutter' | 'landing' | 'perched'>('perched');
	let touchdownFlap = $state(false);
	let moveCommand: (anchor: string) => boolean = () => false;
	let routineCommand: (routine?: ButterflyRoutine) => boolean = () => false;
	const touchdownFlapMs = 900;
	const previewCenterX = $derived(size / 2);
	const previewCenterY = $derived((size * 0.6875) / 2);
	const previewPoints = $derived(
		previewPath
			.map(
				(point) => `${point.x - viewportX + previewCenterX},${point.y - viewportY + previewCenterY}`
			)
			.join(' ')
	);

	export function moveTo(anchor: string): boolean {
		return moveCommand(anchor);
	}

	export function runRoutine(routine?: ButterflyRoutine): boolean {
		return routineCommand(routine);
	}

	onMount(() => {
		let currentAnchor: HTMLElement | undefined;
		let animation: Animation | undefined;
		let activeKind: 'travel' | 'routine' | undefined;
		let generation = 0;
		let stageTimers: number[] = [];
		let entryTimer: number | undefined;
		let stopped = false;
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

		const anchors = () =>
			Array.from((anchorRoot ?? document).querySelectorAll<HTMLElement>(selector)).filter(
				(anchor) => anchor.getClientRects().length > 0
			);

		const positionFor = (anchor: HTMLElement): FlightPosition => {
			const rect = anchor.getBoundingClientRect();
			return {
				x: rect.right + window.scrollX - size * 0.95,
				y: rect.top + window.scrollY - size * 0.44
			};
		};

		const transformFor = (point: FlightPosition, angle = 0) =>
			`translate3d(${point.x}px, ${point.y}px, 0) rotate(${angle}deg)`;

		const syncViewportOffset = () => {
			viewportX = window.scrollX;
			viewportY = window.scrollY;
			flyer.style.left = `${-viewportX}px`;
			flyer.style.top = `${-viewportY}px`;
		};

		const placeAt = (anchor: HTMLElement) => {
			flyer.style.transform = transformFor(positionFor(anchor));
		};

		const placeOffscreen = () => {
			const requestedSide = entry?.from ?? 'right';
			const side =
				requestedSide === 'random'
					? (['left', 'right', 'top'] as const)[Math.floor(Math.random() * 3)]
					: requestedSide;
			const margin = size * 1.4;
			const horizontal = window.scrollX + window.innerWidth * (0.2 + Math.random() * 0.6);
			const vertical = window.scrollY + window.innerHeight * (0.14 + Math.random() * 0.48);
			const position =
				side === 'left'
					? { x: window.scrollX - margin, y: vertical }
					: side === 'top'
						? { x: horizontal, y: window.scrollY - margin }
						: { x: window.scrollX + window.innerWidth + margin, y: vertical };
			flyer.style.transform = transformFor(position);
		};

		const renderedPose = () => {
			const matrix = new DOMMatrixReadOnly(getComputedStyle(flyer).transform);
			return {
				x: matrix.e,
				y: matrix.f,
				angle: Math.atan2(matrix.b, matrix.a) * (180 / Math.PI)
			};
		};

		const clearStages = () => {
			for (const timer of stageTimers) window.clearTimeout(timer);
			stageTimers = [];
		};

		const interrupt = () => {
			const pose = renderedPose();
			generation += 1;
			clearStages();
			animation?.cancel();
			animation = undefined;
			activeKind = undefined;
			flyer.style.transform = transformFor(pose, pose.angle);
			return pose;
		};

		const keyframesFor = (path: FlightPoint[], smoothStart = false) =>
			path.map((point) => {
				let offset = point.offset;
				if (smoothStart && offset > 0 && offset < 0.22) {
					const progress = offset / 0.22;
					// Spend extra time near rest, then converge to ordinary path speed with a
					// matching slope so there is no acceleration kink.
					offset += 1.5 * offset * (1 - progress) ** 2;
				}
				return { transform: transformFor(point, point.angle), offset };
			});

		const animatePath = async (
			path: FlightPoint[],
			duration: number,
			kind: 'travel' | 'routine',
			touchdownEligible: boolean,
			startsAirborne: boolean,
			startDelayMs: number,
			onfinish: () => void
		) => {
			const localGeneration = ++generation;
			previewPath = path;
			activeKind = kind;
			perched = false;
			touchdownFlap = false;
			flightMotion = kind === 'routine' || startsAirborne ? 'flutter' : 'takeoff';
			// The path itself decelerates into the anchor. Wings keep their flight cadence until
			// arrival; only then does the renderer perform the distinct touchdown flap.
			stageTimers =
				kind === 'travel' && !startsAirborne
					? [window.setTimeout(() => (flightMotion = 'flutter'), duration * 0.14)]
					: [];
			animation = flyer.animate(keyframesFor(path, startDelayMs > 0), {
				duration,
				delay: startDelayMs,
				// Path offsets already encode acceleration and curvature-aware speed.
				// A second whole-animation easing made long approaches unnaturally crawl.
				easing: 'linear',
				fill: 'forwards'
			});

			try {
				await animation.finished;
				if (!stopped && generation === localGeneration) onfinish();
			} catch {
				// Routines are intentionally cancellable by higher-priority travel.
			} finally {
				if (generation === localGeneration) {
					clearStages();
					animation?.cancel();
					animation = undefined;
					activeKind = undefined;
					touchdownFlap = touchdownEligible && Math.random() < 0.5;
					flightMotion = 'perched';
					perched = true;
				}
			}
		};

		const flyToElement = (destination: HTMLElement, continueAirborne = false) => {
			if (destination === currentAnchor && !activeKind) return;
			const wasAirborne = activeKind !== undefined || continueAirborne;
			const pose = wasAirborne ? interrupt() : renderedPose();
			const to = positionFor(destination);

			if (reducedMotion.matches) {
				currentAnchor = destination;
				placeAt(destination);
				onarrive?.(destination.dataset.butterflyAnchor ?? '');
				return;
			}

			const path = createNaturalFlightPath(pose, to, Math.random, {
				airborne: wasAirborne,
				initialAngle: pose.angle,
				landingLoopChance
			});
			const duration = calculateFlightDuration(path, maxFlightSpeed, flightMs);
			void animatePath(path, duration, 'travel', true, wasAirborne, 0, () => {
				currentAnchor = destination;
				placeAt(destination);
				onarrive?.(destination.dataset.butterflyAnchor ?? '');
			});
		};

		const flyNext = () => {
			if (activeKind === 'travel') return;
			const available = anchors();
			if (available.length < 2) return;
			const currentIndex = Math.max(0, currentAnchor ? available.indexOf(currentAnchor) : 0);
			flyToElement(available[(currentIndex + 1) % available.length]);
		};

		routineCommand = (requestedRoutine) => {
			if (!currentAnchor || activeKind || reducedMotion.matches) return false;
			const routine = requestedRoutine ?? (Math.random() < 0.5 ? 'flap' : 'figure-eight');
			onroutine?.(routine);
			const origin = renderedPose();

			if (routine === 'flap') {
				const stillPath: FlightPoint[] = [
					{ ...origin, angle: 0, offset: 0 },
					{ ...origin, angle: 0, offset: 1 }
				];
				void animatePath(stillPath, 1100, 'routine', false, false, 0, () =>
					placeAt(currentAnchor!)
				);
				return true;
			}

			const path = createFigureEightPath(
				origin,
				Math.max(120, size * (1.85 + Math.random() * 0.5)),
				Math.max(70, size * (0.88 + Math.random() * 0.28)),
				Math.random
			);
			const duration = calculateFlightDuration(path, 270 + Math.random() * 25, 1400);
			void animatePath(path, duration, 'routine', true, false, 180, () => placeAt(currentAnchor!));
			return true;
		};

		moveCommand = (anchorName) => {
			const matches = anchors().filter((anchor) => anchor.dataset.butterflyAnchor === anchorName);
			if (matches.length !== 1) return false;
			flyToElement(matches[0]);
			return true;
		};

		syncViewportOffset();
		const firstAnchor = anchors()[0];
		if (firstAnchor) {
			if (entry && !reducedMotion.matches) {
				placeOffscreen();
				visible = true;
				entryTimer = window.setTimeout(
					() => flyToElement(firstAnchor, true),
					entry.delayMs ?? 2400
				);
			} else {
				currentAnchor = firstAnchor;
				placeAt(firstAnchor);
				visible = true;
			}
		}

		const interval = cycleMs === null ? undefined : window.setInterval(flyNext, cycleMs);
		const reposition = () => {
			if (!stopped && !activeKind && currentAnchor) placeAt(currentAnchor);
		};
		const layoutObserver = new ResizeObserver(reposition);
		layoutObserver.observe(document.body);
		for (const anchor of anchors()) layoutObserver.observe(anchor);
		void document.fonts?.ready.then(reposition);
		const handleScroll = () => syncViewportOffset();
		window.addEventListener('resize', reposition);
		window.addEventListener('scroll', handleScroll, true);

		return () => {
			stopped = true;
			moveCommand = () => false;
			routineCommand = () => false;
			if (interval !== undefined) window.clearInterval(interval);
			if (entryTimer !== undefined) window.clearTimeout(entryTimer);
			layoutObserver.disconnect();
			window.removeEventListener('resize', reposition);
			window.removeEventListener('scroll', handleScroll, true);
			clearStages();
			animation?.cancel();
		};
	});
</script>

{#if (dev || showPath) && previewPath.length > 1}
	<svg class="path-preview" aria-hidden="true">
		<polyline points={previewPoints} />
		<circle
			class="path-start"
			cx={previewPath[0].x - viewportX + previewCenterX}
			cy={previewPath[0].y - viewportY + previewCenterY}
			r="5"
		/>
		<circle
			class="path-end"
			cx={previewPath[previewPath.length - 1].x - viewportX + previewCenterX}
			cy={previewPath[previewPath.length - 1].y - viewportY + previewCenterY}
			r="5"
		/>
	</svg>
{/if}

<button
	bind:this={flyer}
	type="button"
	class:visible
	class:interactive={interactive && perched}
	class="flyer"
	aria-label={actionLabel}
	aria-hidden={!interactive}
	tabindex={interactive ? 0 : -1}
	disabled={!interactive || !perched}
	onclick={() => runRoutine()}
>
	<Butterfly {size} motion={flightMotion} landingDuration={touchdownFlapMs} {touchdownFlap} />
</button>

<style>
	.path-preview {
		position: fixed;
		inset: 0;
		z-index: 49;
		height: 100vh;
		width: 100vw;
		overflow: visible;
		pointer-events: none;
	}

	.path-preview polyline {
		fill: none;
		stroke: var(--brand-terracotta, #c6551b);
		stroke-dasharray: 5 5;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-width: 2;
		opacity: 0.7;
	}

	.path-preview circle {
		stroke: var(--background);
		stroke-width: 2;
	}

	.path-start {
		fill: var(--brand-sage, #7b8a4d);
	}

	.path-end {
		fill: var(--brand-terracotta, #c6551b);
	}

	.flyer {
		position: fixed;
		top: 0;
		left: 0;
		z-index: 50;
		margin: 0;
		padding: 0;
		border: 0;
		background: transparent;
		pointer-events: none;
		opacity: 0;
		transform-origin: center;
		will-change: transform;
	}

	.flyer.visible {
		opacity: 1;
	}

	.flyer.interactive {
		cursor: pointer;
		pointer-events: auto;
	}

	.flyer.interactive:focus-visible {
		border-radius: 0.5rem;
		outline: 2px solid var(--ring);
		outline-offset: 4px;
	}
</style>
