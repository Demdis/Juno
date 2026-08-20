<script lang="ts">
	import * as Sentry from '@sentry/sveltekit';

	let pending = $state(false);

	async function throwTestError() {
		pending = true;
		try {
			await Sentry.startSpan({ name: 'Example Frontend Span', op: 'test' }, async () => {
				const res = await fetch('/__dev/sentry/error');
				if (!res.ok) {
					throw new Error('Sentry Example Frontend Error');
				}
			});
		} finally {
			pending = false;
		}
	}
</script>

<svelte:head>
	<title>Sentry example · Juno</title>
</svelte:head>

<main class="mx-auto min-h-screen max-w-3xl px-4 py-10 sm:px-6">
	<header class="mb-8">
		<p class="text-sm font-medium text-destructive">Local development only</p>
		<h1 class="mt-1 text-3xl font-semibold">Sentry example</h1>
		<p class="mt-2 text-sm text-muted-foreground">
			Trigger a client error and a server route error so they appear in the staging Sentry project.
		</p>
	</header>

	<button
		class="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
		type="button"
		disabled={pending}
		onclick={throwTestError}
	>
		Throw error with trace
	</button>
</main>
