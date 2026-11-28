<script lang="ts">
	import { resolve } from '$app/paths';
	import ScenarioFrame from '$lib/dev/component-playground/scenario-frame.svelte';
	import { componentScenarios, getComponentScenario } from '$lib/dev/component-playground/registry';
	import { playgroundAspects } from '$lib/dev/component-playground/types';
	import { watch } from 'runed';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// Portalled menus live outside the preview tree. Synchronize their browser theme too,
	// restoring the application theme when this development page unmounts.
	watch(
		() => data.theme,
		(theme) => {
			const previous = document.documentElement.classList.contains('dark');
			document.documentElement.classList.toggle('dark', theme === 'dark');
			return () => document.documentElement.classList.toggle('dark', previous);
		},
		{ lazy: false }
	);
	const selectedScenario = $derived(getComponentScenario(data.scenarioId)!);
	const selectedState = $derived(
		selectedScenario.states.find((state) => state.id === data.stateId)!
	);
	const selectedAspect = $derived({
		...playgroundAspects.find((aspect) => aspect.id === data.aspectId)!,
		width: data.width,
		height: data.height
	});
	const groups = $derived([...new Set(componentScenarios.map((scenario) => scenario.group))]);

	function selectionUrl(
		scenario: string,
		state: string,
		aspect = data.aspectId
	): `/__dev/components?${string}` {
		const query = new URLSearchParams({ scenario, state, aspect, theme: data.theme });
		return `/__dev/components?${query.toString()}`;
	}

	function sectionUrl(section: string): `/__dev/components?${string}` {
		const query = new URLSearchParams({
			scenario: data.scenarioId,
			state: data.stateId,
			aspect: data.aspectId,
			theme: data.theme,
			width: String(data.width),
			height: String(data.height),
			section
		});
		return `/__dev/components?${query.toString()}`;
	}
</script>

<svelte:head>
	<title>{selectedScenario.title} · Component playground · Juno</title>
</svelte:head>

{#if data.capture || data.presentation}
	<main
		class:dark={data.theme === 'dark'}
		class="w-fit bg-background text-foreground"
		data-dev-capture-mode={data.capture ? '' : undefined}
		data-dev-presentation-mode={data.presentation && !data.capture ? '' : undefined}
	>
		{#key `${data.scenarioId}:${data.stateId}:${data.aspectId}:${data.width}:${data.height}:${data.section}`}
			<ScenarioFrame
				renderer={selectedScenario.renderer}
				state={data.stateId}
				aspect={selectedAspect}
				capture={data.capture}
				section={data.section}
			/>
		{/key}
	</main>
{:else}
	<div
		class:dark={data.theme === 'dark'}
		class="grid min-h-screen grid-cols-[18rem_minmax(0,1fr)] bg-background text-foreground"
	>
		<aside class="border-r bg-background" aria-label="Component scenarios">
			<div class="sticky top-0 flex h-screen flex-col">
				<header class="border-b p-5">
					<p class="text-xs font-semibold tracking-wide text-destructive uppercase">
						Local development only
					</p>
					<h1 class="mt-1 text-xl font-semibold">Components</h1>
					<nav class="mt-3 flex gap-3 text-sm" aria-label="Development tools">
						<a class="text-muted-foreground hover:text-foreground" href={resolve('/__dev/users')}
							>Users</a
						>
						<a class="font-medium" href={resolve('/__dev/components')} aria-current="page"
							>Components</a
						>
						<a class="text-muted-foreground hover:text-foreground" href={resolve('/__dev/flow')}
							>Flow</a
						>
					</nav>
				</header>

				<nav class="min-h-0 flex-1 overflow-y-auto p-3" aria-label="Scenario states">
					{#each groups as group (group)}
						<section class="mb-5">
							<h2 class="px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
								{group}
							</h2>
							<div class="mt-1 grid gap-1">
								{#each componentScenarios.filter((scenario) => scenario.group === group) as scenario (scenario.id)}
									<p class="px-2 pt-2 text-sm font-medium">{scenario.title}</p>
									{#each scenario.states as state (state.id)}
										<a
											class="rounded-md px-3 py-1.5 text-sm hover:bg-muted"
											class:bg-muted={scenario.id === data.scenarioId && state.id === data.stateId}
											class:font-medium={scenario.id === data.scenarioId &&
												state.id === data.stateId}
											href={resolve(selectionUrl(scenario.id, state.id))}
											aria-current={scenario.id === data.scenarioId && state.id === data.stateId
												? 'page'
												: undefined}>{state.label}</a
										>
									{/each}
								{/each}
							</div>
						</section>
					{/each}
				</nav>
			</div>
		</aside>

		<main class="min-w-0">
			<header
				class="flex flex-wrap items-start justify-between gap-4 border-b bg-background px-6 py-5"
			>
				<div>
					<p class="text-sm text-muted-foreground">{selectedScenario.group}</p>
					<h2 class="text-2xl font-semibold">{selectedScenario.title} · {selectedState.label}</h2>
					{#if selectedScenario.description}
						<p class="mt-1 text-sm text-muted-foreground">{selectedScenario.description}</p>
					{/if}
					<nav
						class="mt-3 flex flex-wrap items-center gap-3 text-sm"
						aria-label="Isolated sections"
					>
						<span class="text-muted-foreground">Preview section:</span>
						{#each selectedScenario.sections as section (section)}
							<a class="underline underline-offset-4" href={resolve(sectionUrl(section))}
								>{section}</a
							>
						{/each}
					</nav>
				</div>
				<nav class="flex rounded-lg border bg-muted/30 p-1" aria-label="Preview aspect">
					<a
						class="rounded-md px-3 py-1.5 text-sm hover:bg-background"
						href={resolve(
							`/__dev/components?${new URLSearchParams({ scenario: data.scenarioId, state: data.stateId, aspect: data.aspectId, theme: data.theme === 'dark' ? 'light' : 'dark' })}`
						)}>{data.theme === 'dark' ? 'Light mode' : 'Dark mode'}</a
					>
					{#each playgroundAspects as aspect (aspect.id)}
						<a
							class="rounded-md px-3 py-1.5 text-sm hover:bg-background"
							class:bg-background={aspect.id === data.aspectId}
							class:shadow-sm={aspect.id === data.aspectId}
							href={resolve(selectionUrl(data.scenarioId, data.stateId, aspect.id))}
							aria-current={aspect.id === data.aspectId ? 'page' : undefined}>{aspect.label}</a
						>
					{/each}
				</nav>
			</header>

			<div class="overflow-auto p-8">
				<div class="w-fit overflow-hidden rounded-xl border bg-background shadow-sm">
					{#key `${data.scenarioId}:${data.stateId}:${data.aspectId}`}
						<ScenarioFrame
							renderer={selectedScenario.renderer}
							state={data.stateId}
							aspect={selectedAspect}
						/>
					{/key}
				</div>
			</div>
		</main>
	</div>
{/if}
