<script lang="ts">
	import * as Alert from '$lib/components/ui/alert';
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import { Textarea } from '$lib/components/ui/textarea';
	import type { PageProps } from './$types';
	let { data, form }: PageProps = $props();
	const copy = async (text: string) => navigator.clipboard.writeText(text);
</script>

<svelte:head><title>Embed distribution · {data.conversation.title} · Juno</title></svelte:head>

<div class="py-8">
	<header>
		<p class="text-sm font-medium text-muted-foreground">Conversation settings</p>
		<h2 class="mt-1 text-2xl font-semibold">Embed distribution</h2>
		<p class="mt-2 max-w-3xl text-sm text-muted-foreground">
			Create revocable placements for external websites. Placements control distribution and
			attribution; they never grant participant access.
		</p>
	</header>

	{#if form?.error}
		<Alert.Root variant="destructive" class="mt-6"
			><Alert.Title>Could not save placement</Alert.Title><Alert.Description
				>{form.error === 'stale'
					? 'This placement changed in another session. Reload and try again.'
					: form.error === 'invalid-origin-policy'
						? 'Check each origin narrowing rule. Use only exact HTTPS origins or controlled HTTPS subdomain wildcards.'
						: form.error === 'not-public'
							? 'Active embeds require a public conversation.'
							: form.error === 'authentication-required'
								? 'Active embeds are not available when authentication is required.'
								: form.error === 'host-not-found'
									? 'The selected host is unavailable or disabled.'
									: form.error === 'source-not-found'
										? 'The selected source is unavailable or disabled.'
										: 'The placement was invalid or could not be found.'}</Alert.Description
			></Alert.Root
		>
	{:else if data.notice}<p class="mt-6 rounded-lg border bg-muted/40 p-3 text-sm" role="status">
			Distribution settings saved.
		</p>{/if}

	{#if !data.policy || data.policy.mode === 'disabled'}
		<Alert.Root variant="destructive" class="mt-6"
			><Alert.Title>Organization embedding is disabled</Alert.Title><Alert.Description
				>Placements cannot run until an organization administrator enables an embedding policy.</Alert.Description
			></Alert.Root
		>
	{:else if data.policy.mode === 'anywhere'}
		<Alert.Root class="mt-6"
			><Alert.Title>Embedding is allowed anywhere</Alert.Title><Alert.Description
				>Any HTTPS website can frame an active placement. Host-provided identity is not eligible
				under this policy.</Alert.Description
			></Alert.Root
		>
	{:else if data.policy.originRules.some((rule) => rule.includes('*'))}
		<Alert.Root class="mt-6"
			><Alert.Title>The organization policy contains wildcards</Alert.Title><Alert.Description
				>Wildcard-matched origins cannot use unsigned host identity. Narrow placements to exact
				origins where continuity is required.</Alert.Description
			></Alert.Root
		>
	{/if}

	<section class="mt-8">
		<h3 class="text-xl font-semibold">Placements</h3>
		<div class="mt-5 grid gap-6">
			{#each data.placements as placement (placement.id)}
				<article class="rounded-xl border bg-card p-5 shadow-sm">
					<div class="flex flex-wrap items-center justify-between gap-3">
						<div>
							<h4 class="font-semibold">{placement.name}</h4>
							<code class="text-xs text-muted-foreground">{placement.locator}</code>
						</div>
						<Badge variant={placement.status === 'active' ? 'default' : 'secondary'}
							>{placement.status}</Badge
						>
					</div>
					<div class="mt-4 grid gap-2 rounded-lg bg-muted/40 p-4 text-xs sm:grid-cols-2">
						<p><strong>Organization:</strong> <code>{placement.origins.organization}</code></p>
						<p><strong>Trusted host:</strong> <code>{placement.origins.host}</code></p>
						<p><strong>Placement:</strong> <code>{placement.origins.placement}</code></p>
						<p><strong>Effective:</strong> <code>{placement.origins.effective}</code></p>
						<p class="sm:col-span-2">
							<strong>Host identity:</strong>
							{placement.origins.hostIdentityEligibleOrigins.length
								? `Eligible on ${placement.origins.hostIdentityEligibleOrigins.join(', ')}`
								: 'Not eligible; Juno-managed anonymous continuity is used.'}
						</p>
					</div>
					<div class="mt-4 flex gap-2">
						<Input
							readonly
							value={placement.markup}
							aria-label={`Loader markup for ${placement.name}`}
							class="font-mono text-xs"
						/><Button type="button" variant="outline" onclick={() => copy(placement.markup)}
							>Copy loader</Button
						>
					</div>
					<details class="mt-5">
						<summary class="cursor-pointer text-sm font-medium">Edit placement</summary>
						<form method="POST" action="?/update" class="mt-4 grid gap-4 sm:grid-cols-2">
							<input type="hidden" name="placementId" value={placement.id} /><input
								type="hidden"
								name="expectedUpdatedAt"
								value={placement.updatedAt}
							/>
							<div class="grid gap-2">
								<Label for={`name-${placement.id}`}>Name</Label><Input
									id={`name-${placement.id}`}
									name="name"
									value={placement.name}
									required
									maxlength={200}
								/>
							</div>
							<div class="grid gap-2">
								<Label for={`host-${placement.id}`}>Trusted host (optional)</Label><select
									id={`host-${placement.id}`}
									name="hostId"
									value={placement.hostId ?? ''}
									class="h-9 rounded-md border bg-background px-3 text-sm"
									><option value="">No trusted host</option
									>{#each data.hosts as host (host.id)}<option value={host.id}
											>{host.name} ({host.status})</option
										>{/each}</select
								>
							</div>
							<label class="flex items-center gap-2 text-sm sm:col-span-2"
								><input
									type="checkbox"
									name="narrowOrigins"
									value="yes"
									checked={placement.originRules !== null}
								/> Narrow organization/host origins for this placement</label
							>
							<div class="grid gap-2 sm:col-span-2">
								<Label for={`rules-${placement.id}`}>Narrowing origin rules, one per line</Label
								><Textarea
									id={`rules-${placement.id}`}
									name="originRules"
									rows={3}
									value={placement.originRules?.join('\n') ?? ''}
								/>
							</div>
							<div class="grid gap-2">
								<Label for={`source-${placement.id}`}>Fixed source (optional)</Label><select
									id={`source-${placement.id}`}
									name="sourceId"
									value={placement.sourceId ?? ''}
									class="h-9 rounded-md border bg-background px-3 text-sm"
									><option value="">No source</option
									>{#each data.sources as source (source.id)}<option value={source.id}
											>{source.name} ({source.status})</option
										>{/each}</select
								>
							</div>
							<div class="grid gap-2">
								<Label for={`channel-${placement.id}`}>Fixed channel (optional)</Label><Input
									id={`channel-${placement.id}`}
									name="channel"
									value={placement.channel ?? ''}
									maxlength={200}
								/>
							</div>
							<div><Button type="submit" size="sm">Save placement</Button></div>
						</form>
					</details>
					<div class="mt-4 flex flex-wrap gap-2">
						<form method="POST" action="?/setStatus">
							<input type="hidden" name="placementId" value={placement.id} /><input
								type="hidden"
								name="expectedUpdatedAt"
								value={placement.updatedAt}
							/><input
								type="hidden"
								name="status"
								value={placement.status === 'active' ? 'disabled' : 'active'}
							/><Button size="sm" variant="outline" type="submit"
								>{placement.status === 'active' ? 'Disable' : 'Enable'}</Button
							>
						</form>
						<form method="POST" action="?/rotate">
							<input type="hidden" name="placementId" value={placement.id} /><input
								type="hidden"
								name="expectedUpdatedAt"
								value={placement.updatedAt}
							/><Button size="sm" variant="destructive" type="submit">Rotate locator</Button>
						</form>
					</div>
				</article>
			{:else}<p class="rounded-xl border p-8 text-center text-sm text-muted-foreground">
					No embed placements yet.
				</p>{/each}
		</div>
	</section>

	<section class="mt-8 rounded-xl border bg-card p-6 shadow-sm">
		<h3 class="text-xl font-semibold">Create placement</h3>
		<form method="POST" action="?/create" class="mt-5 grid gap-4 sm:grid-cols-2">
			<div class="grid gap-2">
				<Label for="new-name">Name</Label><Input
					id="new-name"
					name="name"
					required
					maxlength={200}
					placeholder="Main website"
				/>
			</div>
			<div class="grid gap-2">
				<Label for="new-host">Trusted host (optional)</Label><select
					id="new-host"
					name="hostId"
					class="h-9 rounded-md border bg-background px-3 text-sm"
					><option value="">No trusted host</option
					>{#each data.hosts.filter((host) => host.status === 'active') as host (host.id)}<option
							value={host.id}>{host.name}</option
						>{/each}</select
				>
			</div>
			<label class="flex items-center gap-2 text-sm sm:col-span-2"
				><input type="checkbox" name="narrowOrigins" value="yes" /> Narrow origins for this placement</label
			>
			<div class="grid gap-2 sm:col-span-2">
				<Label for="new-rules">Narrowing origin rules, one per line</Label><Textarea
					id="new-rules"
					name="originRules"
					rows={3}
				/>
			</div>
			<div class="grid gap-2">
				<Label for="new-source">Fixed source (optional)</Label><select
					id="new-source"
					name="sourceId"
					class="h-9 rounded-md border bg-background px-3 text-sm"
					><option value="">No source</option
					>{#each data.sources.filter((source) => source.status === 'active') as source (source.id)}<option
							value={source.id}>{source.name}</option
						>{/each}</select
				>
			</div>
			<div class="grid gap-2">
				<Label for="new-channel">Fixed channel (optional)</Label><Input
					id="new-channel"
					name="channel"
					maxlength={200}
				/>
			</div>
			<div><Button type="submit">Create placement</Button></div>
		</form>
	</section>
</div>
