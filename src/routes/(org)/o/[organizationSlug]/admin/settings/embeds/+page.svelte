<script lang="ts">
	import * as Alert from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Textarea } from '$lib/components/ui/textarea';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
	const policyOriginExample = 'https://example.org\nhttps://*.partner.example.org';
	const hostOriginExample = 'https://www.example.org\nhttps://app.example.org';
</script>

<svelte:head><title>Iframe embeds · {data.organization.name} · Juno</title></svelte:head>

<div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header>
		<p class="text-sm font-medium text-muted-foreground">Organization settings</p>
		<h1 class="mt-1 text-3xl font-semibold tracking-tight">Iframe embeds</h1>
		<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
			Control which websites may embed explicitly published conversation placements.
		</p>
	</header>

	{#if form?.error}
		<Alert.Root variant="destructive" class="mt-6"
			><Alert.Title>Could not save embed settings</Alert.Title><Alert.Description
				>{form.error === 'stale'
					? 'These settings changed in another session. Reload and try again.'
					: form.error === 'invalid-origin-policy'
						? 'Check every origin. Use an HTTPS origin such as https://example.org or a controlled wildcard such as https://*.example.org. Do not include paths, queries, credentials, or public-suffix wildcards.'
						: form.error === 'conflict'
							? 'A host with this name or origin already exists.'
							: 'The submitted settings were invalid or unavailable.'}</Alert.Description
			></Alert.Root
		>
	{:else if data.notice}
		<p class="mt-6 rounded-lg border bg-muted/40 p-3 text-sm" role="status">
			Embed settings saved.
		</p>
	{/if}

	<Alert.Root class="mt-8">
		<Alert.Title>Origins are a security boundary</Alert.Title>
		<Alert.Description>
			Wildcard and “anywhere” policies expand who can frame a placement. Unsigned host IDs provide
			continuity only—not authentication. Every exact origin grouped into one trusted host can
			impersonate identifiers from every other origin in that host.
		</Alert.Description>
	</Alert.Root>

	<section class="mt-8 rounded-xl border bg-card p-6 shadow-sm">
		<h2 class="text-xl font-semibold">Organization policy</h2>
		<form method="POST" action="?/updatePolicy" class="mt-5 grid gap-4">
			<input type="hidden" name="expectedUpdatedAt" value={data.policy?.updatedAt ?? ''} />
			<div class="grid gap-2">
				<Label for="policy-mode">Embedding policy</Label>
				<select
					id="policy-mode"
					name="mode"
					value={data.policy?.mode ?? 'disabled'}
					class="h-9 rounded-md border bg-background px-3 text-sm"
				>
					<option value="disabled">Disabled</option><option value="allowlist"
						>Allowlisted origins</option
					><option value="anywhere">Anywhere</option>
				</select>
			</div>
			<div class="grid gap-2">
				<Label for="policy-origins">Allowed origin rules, one per line</Label>
				<Textarea
					id="policy-origins"
					name="originRules"
					rows={6}
					value={data.policy?.originRules.join('\n') ?? ''}
					placeholder={policyOriginExample}
				/>
				<p class="text-xs text-muted-foreground">
					Rules are used only in allowlist mode. Wildcards match subdomains, never the apex. Add
					both rules when both are needed.
				</p>
			</div>
			<div><Button type="submit">Save policy</Button></div>
		</form>
	</section>

	<section class="mt-8">
		<h2 class="text-xl font-semibold">Reusable trusted hosts</h2>
		<p class="mt-1 text-sm text-muted-foreground">
			A host combines exact origins that intentionally share one identity namespace.
		</p>
		<div class="mt-5 grid gap-5">
			{#each data.hosts as host (host.id)}
				<article class="rounded-xl border bg-card p-5 shadow-sm">
					<div class="flex items-center justify-between gap-3">
						<h3 class="font-semibold">{host.name}</h3>
						<Badge variant={host.status === 'active' ? 'default' : 'secondary'}>{host.status}</Badge
						>
					</div>
					<form method="POST" action="?/updateHost" class="mt-4 grid gap-3 sm:grid-cols-2">
						<input type="hidden" name="hostId" value={host.id} /><input
							type="hidden"
							name="expectedUpdatedAt"
							value={host.updatedAt}
						/><input type="hidden" name="status" value={host.status} />
						<div class="grid gap-2">
							<Label for={`host-name-${host.id}`}>Name</Label><Input
								id={`host-name-${host.id}`}
								name="name"
								value={host.name}
								required
								maxlength={200}
							/>
						</div>
						<div class="grid gap-2">
							<Label for={`identity-${host.id}`}>Identity mode</Label><select
								id={`identity-${host.id}`}
								name="identityMode"
								value={host.identityMode}
								class="h-9 rounded-md border bg-background px-3 text-sm"
								><option value="juno_anonymous">Juno-managed anonymous</option><option
									value="host_provided">Unsigned host ID continuity</option
								></select
							>
						</div>
						<div class="grid gap-2 sm:col-span-2">
							<Label for={`origins-${host.id}`}>Exact origins, one per line</Label><Textarea
								id={`origins-${host.id}`}
								name="exactOrigins"
								rows={4}
								value={host.exactOrigins.join('\n')}
								required
							/>
						</div>
						<div><Button type="submit" size="sm">Save host</Button></div>
					</form>
					<form method="POST" action="?/setHostStatus" class="mt-3">
						<input type="hidden" name="hostId" value={host.id} /><input
							type="hidden"
							name="expectedUpdatedAt"
							value={host.updatedAt}
						/><input
							type="hidden"
							name="status"
							value={host.status === 'active' ? 'disabled' : 'active'}
						/><Button type="submit" size="sm" variant="outline"
							>{host.status === 'active' ? 'Disable' : 'Enable'} host</Button
						>
					</form>
				</article>
			{/each}
		</div>
	</section>

	<section class="mt-8 rounded-xl border bg-card p-6 shadow-sm">
		<h2 class="text-xl font-semibold">Create trusted host</h2>
		<form method="POST" action="?/createHost" class="mt-5 grid gap-4 sm:grid-cols-2">
			<div class="grid gap-2">
				<Label for="new-host-name">Name</Label><Input
					id="new-host-name"
					name="name"
					required
					maxlength={200}
				/>
			</div>
			<div class="grid gap-2">
				<Label for="new-identity">Identity mode</Label><select
					id="new-identity"
					name="identityMode"
					class="h-9 rounded-md border bg-background px-3 text-sm"
					><option value="juno_anonymous">Juno-managed anonymous</option><option
						value="host_provided">Unsigned host ID continuity</option
					></select
				>
			</div>
			<div class="grid gap-2 sm:col-span-2">
				<Label for="new-origins">Exact origins, one per line</Label><Textarea
					id="new-origins"
					name="exactOrigins"
					rows={4}
					placeholder={hostOriginExample}
					required
				/>
			</div>
			<div><Button type="submit">Create host</Button></div>
		</form>
	</section>
</div>
