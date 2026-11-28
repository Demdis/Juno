# Butterfly mascot

**Status:** Motion prototype with initial participant-voting integration

Juno's butterfly mascot is a four-segment SVG mark with an interruptible flight controller. The
prototype is intentionally isolated in the development component playground while its visual
language, motion, and page-integration API are refined.

Open the current visual states under **Brand → Butterfly mascot** at `/__dev/components`. Open the
interactive flight lab at `/__dev/components/butterfly`. Use
`/__dev/components/butterfly/voting-entry` to replay the production voting-card entrance against
active and completed card fixtures.

## Architecture

The prototype has three implementation layers.

### Butterfly rendering

`src/lib/components/butterfly.svelte` owns the SVG and wing animation engine. It does not know about
pages, anchors, or flight paths.

Props:

- `size`: rendered width in pixels;
- `motion`: `still`, `perched`, `takeoff`, `flutter`, or `landing`;
- `label`: accessible image label when the rendering is exposed independently.

The wing engine uses the Web Animations API. Playback rate changes preserve the current wing phase,
so takeoff accelerates into fast flight, landing slows down, and landing completes with a soft final
opening rather than resetting the wings. A perched butterfly stays open and performs an occasional
small double-flap. Reduced-motion preferences suppress these animations.

### Flight-path geometry

`src/lib/components/butterfly-flight-path.ts` is independent of Svelte and the DOM. It creates sampled
cubic Bézier keyframes with arc-length-normalized offsets:

- `createNaturalFlightPath(...)` creates rounded takeoff, travel, and landing curves. Long journeys
  use two alternating peaks. Dedicated takeoff and landing control points preserve a vertical gesture
  without attaching visible straight stems or hooks. A visible low-frequency sine drift moves
  perpendicular to the main spline during cruise, so the butterfly continuously follows the actual
  wave tangent instead of gliding along straight-looking rails. The drift fades out before touchdown.
  Curvature is converted through a bounded, smoothed timing envelope, so the
  butterfly gradually slows before tight turns and accelerates as the path straightens. Every path
  also receives a smooth, progressive touchdown slowdown over its final section. A minority of landings
  add an open, tightening loop whose distinct entry and exit feed continuously into the landing
  curve. Because the browser ultimately animates sampled keyframes rather than the analytic Bézier,
  two light corner-cutting passes remove finite-sampling corners across every curve and loop join. An
  interrupted airborne journey continues from the current position and heading instead of
  performing another vertical takeoff.
- `createFigureEightPath(...)` creates a natural figure-eight that returns exactly to its origin.
  Its direction, tilt, lobe balance, lift, proportions, and duration vary between performances. The
  actor gives it a 180 ms preparation pause and smoothly accelerates through the first 22% of its
  path before matching ordinary flight speed.

The butterfly's visual front is the top of its body. Each path point therefore includes a rotation
that follows the path tangent. Rotation eases in after takeoff and returns to the resting orientation
before landing.

Geometry invariants are tested in `src/lib/components/butterfly-flight-path.spec.ts`.

### Flight actor

`src/lib/components/butterfly-flight.svelte` connects the renderer to DOM anchors. It owns the active
position, animation, routine, interruption, and optional automatic cycle.

An anchor is currently an element with a unique name:

```svelte
<section data-butterfly-anchor="results">...</section>
```

The actor can scope discovery to a supplied `anchorRoot`; otherwise it searches the document. Anchor
coordinates use document space, so scrolling does not invalidate a path. Font completion, resizing,
and observed layout changes reposition a perched butterfly.

Important props:

- `selector`: anchor selector, defaulting to `[data-butterfly-anchor]`;
- `anchorRoot`: optional query scope;
- `size`: butterfly size;
- `flightMs`: minimum journey duration, defaulting to 900 ms so short hops remain short;
- `cycleMs`: optional automatic-cycle interval; `null` disables automatic travel;
- `interactive`: whether the perched butterfly is clickable; disabled by default;
- `entry`: optional left, right, top, or randomized off-screen entry with a delay;
- `maxFlightSpeed`: upper straight-line speed, defaulting to 250 px/s; total duration scales with
  path length while curved sections automatically run slower;
- `landingLoopChance`: probability of the optional landing loop;
- `showPath`: forces the sampled-path overlay outside development; it is automatic while SvelteKit's `dev` flag is true;
- `actionLabel`: caller-owned accessible action label;
- `onarrive` and `onroutine`: lifecycle callbacks.

Imperative commands are exposed through a bound component instance:

```svelte
<script lang="ts">
	import ButterflyFlight from '$lib/components/butterfly-flight.svelte';

	let butterfly: {
		moveTo: (anchor: string) => boolean;
		runRoutine: (routine?: 'flap' | 'figure-eight') => boolean;
	};
</script>

<ButterflyFlight bind:this={butterfly} interactive />

<button onclick={() => butterfly.moveTo('results')}>Guide to results</button>
<button onclick={() => butterfly.runRoutine('figure-eight')}>Fly a loop</button>
```

Both commands return whether they were accepted. `moveTo` rejects missing or duplicate anchor names.
Routines are accepted only while perched. With reduced motion enabled, travel resolves immediately
and decorative routines are rejected.

## Routines and interruption

Clicking an interactive perched butterfly randomly chooses between:

1. a short stationary flap; and
2. a natural figure-eight variant that lands back on the same anchor.

Flying wingbeats use a slightly randomized fast base cadence with smooth ongoing tempo variation.
Figure-eight, initial-entry, and anchor-to-anchor journeys decelerate geometrically through their
final path section while retaining the flight wing cadence. Only after the path animation has reached
the anchor does the actor switch to rest. At that point there is a 50% chance that the wings settle
open, pause for 350 ms, and perform one ordinary flight-speed touchdown flap; otherwise they simply
settle open. The stationary `flap` routine never adds a second touchdown flap. No touchdown gesture
can begin while the butterfly is moving.

A movement command has priority over an idle routine. If movement is requested during a routine, the
actor reads the butterfly's rendered document position and rotation, cancels the routine, and builds
an airborne continuation from that exact pose. It does not snap back to the old anchor or restart
with a vertical takeoff.

Automatic travel does not interrupt another anchor-to-anchor journey, but it may interrupt an idle
routine. Explicit `moveTo` commands may redirect either kind of active movement.

## Participant voting integration

The participant voting route renders one actor with automatic cycling disabled when the conversation's
`butterflyEnabled` setting is on (the default). Administrators can turn the mascot off in conversation
settings; the voting page then omits the actor and its intent handlers. When an active card
anchor is available, the butterfly starts beyond a random viewport edge, waits 2.2 seconds, begins
fast airborne flapping immediately, flies to the card, and perches over its top-right edge. Entry is
explicitly treated as already airborne rather than as a slow perched takeoff. Reduced-motion users
see it placed directly at the card without the off-screen journey.

The participant statement textarea is a second anchor. Focusing it schedules a move to the textarea's
top-right edge after 5 seconds. Interacting with the active voting card schedules the return trip after the
same delay. Every new relevant focus or pointer intent replaces the pending timer, and moving
elsewhere cancels it, so quickly shifting focus does not send the butterfly back and forth. The page
owns this timing policy; the actor still only receives ordinary `moveTo(...)` commands.

`ConversationVotingShell` owns the stable `active-voting-card` anchor because it owns the active card
surface across statement and flow-card kinds. The route owns the actor and page policy:

```svelte
<ButterflyFlight
	selector="[data-butterfly-anchor='active-voting-card'], [data-butterfly-anchor='participant-statement-input']"
	size={58}
	entry={{ from: 'random', delayMs: 2200 }}
	interactive
	actionLabel={m.conversation_action_butterfly_flutter()}
/>
```

The localized action label lives in the conversation actions message domain. Card changes preserve
the same shell anchor; resize observation moves a perched butterfly when the canonical card's size
changes.

## Development verification

Use the flight lab to exercise clicks, routines, automatic movement, interruption, scrolling, and
layout changes. Development mode automatically shows the path: the dashed terracotta line is the
sampled spline, the green point is its start, and the terracotta point is its destination.

```sh
./dev-cli browser open /__dev/components/butterfly
./dev-cli components screenshot --scenario butterfly --state still --aspect square
```

Focused checks:

```sh
pnpm check
pnpm vitest run src/lib/components/butterfly-flight-path.spec.ts \
  src/lib/dev/component-playground/registry.test.ts
```

## Production integration direction

The current actor is appropriate for visual and interaction prototyping. Before broad production
integration, keep page policy outside the actor and introduce a request-bound director/registry:

1. Render one persistent flight actor in the owning layout or page overlay.
2. Register and unregister anchors explicitly instead of relying on global document queries.
3. Add independent trigger adapters for automatic timing, click events, application events, and
   `IntersectionObserver`-based scroll visibility.
4. Define trigger priority centrally. Recommended order: explicit movement, application events,
   automatic movement, then idle routines.
5. Keep interface text caller-owned so production call sites provide localized labels.
6. Pause nonessential triggers when the document is hidden and preserve reduced-motion behavior.

Start with one production page containing a resting anchor, a scroll-triggered anchor, and an
event-triggered anchor. Validate navigation, nested scrolling, mobile layout, and cleanup before
installing the director globally.
