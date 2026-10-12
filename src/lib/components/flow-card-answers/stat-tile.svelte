<script lang="ts">
	import * as Card from '$lib/components/ui/card';

	let { label, value, detail }: { label: string; value: string; detail?: string } = $props();
</script>

<Card.Root class="gap-2 py-4 sm:py-5">
	<Card.Header class="px-4 sm:px-5"><Card.Description>{label}</Card.Description></Card.Header>
	<Card.Content class="px-4 sm:px-5">
		<p class="text-2xl font-semibold sm:text-3xl">{value}</p>
		{#if detail}
			<p class="mt-1 text-xs text-muted-foreground">{detail}</p>
		{/if}
	</Card.Content>
</Card.Root>
