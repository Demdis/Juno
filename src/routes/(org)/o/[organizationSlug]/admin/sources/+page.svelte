<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import { Button } from '$lib/components/ui/button';
	import * as Card from '$lib/components/ui/card';
	import { Input } from '$lib/components/ui/input';
	import { Label } from '$lib/components/ui/label';
	import * as Table from '$lib/components/ui/table';
	import { Textarea } from '$lib/components/ui/textarea';
	import * as m from '$lib/paraglide/messages';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head>
	<title>{m.organization_sources_meta_title({ organization: data.organization.name })}</title>
</svelte:head>

<div class="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-10 lg:py-10">
	<header class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
		<div>
			<p class="text-sm font-medium text-muted-foreground">
				{m.organization_admin_chrome_description()}
			</p>
			<h1 class="mt-1 text-3xl font-semibold tracking-tight">
				{m.organization_sources_title()}
			</h1>
			<p class="mt-2 max-w-2xl text-sm text-muted-foreground">
				{m.organization_sources_description()}
			</p>
		</div>
	</header>

	{#if form?.message}
		<p
			class="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
			role="alert"
		>
			{form.message}
		</p>
	{:else if data.notice}
		<p class="mt-6 rounded-lg border bg-muted/40 p-3 text-sm" role="status">
			{data.notice === 'created'
				? m.organization_sources_notice_created()
				: data.notice === 'updated'
					? m.organization_sources_notice_updated()
					: data.notice === 'disabled'
						? m.organization_sources_notice_disabled()
						: m.organization_sources_notice_enabled()}
		</p>
	{/if}

	{#if data.canEdit}
		<Card.Root class="mt-8">
			<Card.Header>
				<Card.Title>{m.organization_sources_create_title()}</Card.Title>
				<Card.Description>{m.organization_sources_create_description()}</Card.Description>
			</Card.Header>
			<Card.Content>
				<form method="POST" action="?/create" class="grid gap-5 md:grid-cols-2">
					<div class="grid gap-2">
						<Label for="source-name">{m.organization_sources_name()}</Label>
						<Input id="source-name" name="name" maxlength={120} required />
					</div>
					<div class="grid gap-2">
						<Label for="source-tags">{m.organization_sources_tags()}</Label>
						<Input
							id="source-tags"
							name="tags"
							placeholder={m.organization_sources_tags_placeholder()}
							aria-describedby="source-tags-help"
						/>
						<p id="source-tags-help" class="text-xs text-muted-foreground">
							{m.organization_sources_tags_help()}
						</p>
					</div>
					<div class="grid gap-2 md:col-span-2">
						<Label for="source-note">{m.organization_sources_note()}</Label>
						<Textarea id="source-note" name="note" maxlength={2000} rows={3} />
					</div>
					<div class="md:col-span-2">
						<Button type="submit">{m.organization_sources_create_action()}</Button>
					</div>
				</form>
			</Card.Content>
		</Card.Root>
	{/if}

	<section class="mt-8" aria-labelledby="source-list-title">
		<div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
			<div>
				<h2 id="source-list-title" class="text-xl font-semibold">
					{m.organization_sources_list_title()}
				</h2>
				<p class="mt-1 text-sm text-muted-foreground">
					{m.organization_sources_match_count({ count: data.sources.length })}
				</p>
			</div>
			<form method="GET" class="grid gap-3 sm:grid-cols-4">
				<div class="grid gap-1">
					<Label for="source-search" class="text-xs">{m.organization_sources_search()}</Label>
					<Input id="source-search" name="search" value={data.filters.search ?? ''} />
				</div>
				<div class="grid gap-1">
					<Label for="source-status" class="text-xs">{m.organization_sources_status()}</Label>
					<select
						id="source-status"
						name="status"
						class="h-9 rounded-md border bg-background px-3 text-sm"
						value={data.filters.status ?? ''}
					>
						<option value="">{m.organization_sources_all()}</option>
						<option value="active">{m.organization_sources_active()}</option>
						<option value="disabled">{m.organization_sources_disabled()}</option>
					</select>
				</div>
				<div class="grid gap-1">
					<Label for="source-tag-filter" class="text-xs">
						{m.organization_sources_exact_tag()}
					</Label>
					<Input id="source-tag-filter" name="tag" value={data.filters.tag ?? ''} />
				</div>
				<Button type="submit" variant="outline" class="self-end">
					{m.organization_sources_filter()}
				</Button>
			</form>
		</div>

		<div class="mt-5 overflow-x-auto rounded-xl border bg-background shadow-sm">
			<Table.Root>
				<Table.Header class="bg-muted/50">
					<Table.Row>
						<Table.Head>{m.organization_sources_source()}</Table.Head>
						<Table.Head>{m.organization_sources_tags()}</Table.Head>
						<Table.Head>{m.organization_sources_status()}</Table.Head>
						<Table.Head>{m.organization_sources_note()}</Table.Head>
						{#if data.canEdit}
							<Table.Head class="text-right">{m.organization_sources_actions()}</Table.Head>
						{/if}
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each data.sources as source (source.id)}
						<Table.Row>
							<Table.Cell class="min-w-48 align-top">
								<p class="font-medium">{source.name}</p>
								<code class="text-xs text-muted-foreground">{source.slug}</code>
							</Table.Cell>
							<Table.Cell class="max-w-64 align-top">
								<div class="flex flex-wrap gap-1">
									{#each source.tags as tag (tag)}
										<Badge variant="outline">{tag}</Badge>
									{/each}
									{#if source.tags.length === 0}<span class="text-sm text-muted-foreground">—</span
										>{/if}
								</div>
							</Table.Cell>
							<Table.Cell class="align-top">
								<Badge variant={source.status === 'active' ? 'default' : 'secondary'}>
									{source.status === 'active'
										? m.organization_sources_active()
										: m.organization_sources_disabled()}
								</Badge>
							</Table.Cell>
							<Table.Cell
								class="max-w-72 whitespace-normal align-top text-sm text-muted-foreground"
							>
								{source.note ?? '—'}
							</Table.Cell>
							{#if data.canEdit}
								<Table.Cell class="min-w-32 align-top text-right">
									<details class="text-left">
										<summary class="cursor-pointer text-sm font-medium">
											{m.organization_sources_edit()}
										</summary>
										<form method="POST" action="?/update" class="mt-3 grid min-w-72 gap-3">
											<input type="hidden" name="sourceId" value={source.id} />
											<input type="hidden" name="expectedUpdatedAt" value={source.updatedAt} />
											<Label for={`name-${source.id}`}>
												{m.organization_sources_name()}
											</Label>
											<Input id={`name-${source.id}`} name="name" value={source.name} required />
											<Label for={`tags-${source.id}`}>
												{m.organization_sources_tags()}
											</Label>
											<Input id={`tags-${source.id}`} name="tags" value={source.tags.join(', ')} />
											<Label for={`note-${source.id}`}>
												{m.organization_sources_note()}
											</Label>
											<Textarea
												id={`note-${source.id}`}
												name="note"
												value={source.note ?? ''}
												rows={3}
											/>
											<Button type="submit" size="sm">
												{m.organization_sources_save()}
											</Button>
										</form>
									</details>
									<form method="POST" action="?/setStatus" class="mt-3">
										<input type="hidden" name="sourceId" value={source.id} />
										<input type="hidden" name="expectedUpdatedAt" value={source.updatedAt} />
										<input
											type="hidden"
											name="status"
											value={source.status === 'active' ? 'disabled' : 'active'}
										/>
										<Button type="submit" variant="outline" size="sm">
											{source.status === 'active'
												? m.organization_sources_disable()
												: m.organization_sources_enable()}
										</Button>
									</form>
								</Table.Cell>
							{/if}
						</Table.Row>
					{:else}
						<Table.Row>
							<Table.Cell
								colspan={data.canEdit ? 5 : 4}
								class="h-32 text-center text-muted-foreground"
							>
								{m.organization_sources_empty()}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
	</section>
</div>
