<script lang="ts">
	import { Button } from '$lib/components/ui/button';
	import * as m from '$lib/paraglide/messages';
	import type { PageProps } from './$types';
	let { data }: PageProps = $props();
</script>

<svelte:head><title>{m.auth_mcp_meta_title()}</title></svelte:head>

<section class="rounded-xl border bg-background p-6 shadow-sm">
	<p class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Juno Admin MCP</p>
	<h1 class="mt-2 text-2xl font-semibold">{m.auth_mcp_title()}</h1>
	<p class="mt-3 break-words text-sm font-medium">
		{m.auth_mcp_client_request({ client: data.clientName })}
	</p>
	<p class="mt-2 text-xs text-muted-foreground">{m.auth_mcp_unverified()}</p>
	<dl class="mt-4 space-y-2 rounded-md bg-muted/50 p-3 text-xs">
		<div>
			<dt class="font-semibold">{m.auth_mcp_client_id()}</dt>
			<dd class="break-all">{data.clientId}</dd>
		</div>
		<div>
			<dt class="font-semibold">{m.auth_mcp_callback()}</dt>
			<dd class="break-all">{data.callback}</dd>
		</div>
	</dl>
	<ul class="my-5 list-disc space-y-3 ps-5 text-sm">
		{#if data.read}<li>
				<code class="text-xs">admin:inspect</code>
				<p class="mt-1">{m.auth_mcp_read()}</p>
			</li>{/if}
		{#if data.offline}<li>
				<code class="text-xs">offline_access</code>
				<p class="mt-1">{m.auth_mcp_offline()}</p>
			</li>{/if}
		<li>{m.auth_mcp_limits()}</li>
	</ul>
	<p class="mb-5 text-xs text-muted-foreground">{m.auth_mcp_expiry()}</p>
	<form method="POST" class="flex gap-3">
		<Button type="submit" name="decision" value="deny" variant="outline" class="flex-1"
			>{m.auth_mcp_deny()}</Button
		>
		<Button type="submit" name="decision" value="approve" class="flex-1"
			>{m.auth_mcp_approve()}</Button
		>
	</form>
</section>
