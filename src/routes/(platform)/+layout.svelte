<script lang="ts">
	import { page } from '$app/state';
	import PlatformAdminSidebar from '$lib/components/platform-admin-sidebar.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const navigation = [
		{ href: '/admin', label: 'Overview', exact: true },
		{ href: '/admin/users', label: 'Users', exact: false },
		{ href: '/admin/applications', label: 'Applications', exact: false },
		{ href: '/admin/organizations', label: 'Organizations', exact: false }
	] as const;

	const currentSection = $derived(
		navigation.find((item) =>
			item.exact ? page.url.pathname === item.href : page.url.pathname.startsWith(item.href)
		)?.label ?? 'Platform administration'
	);
</script>

<Sidebar.Provider>
	<PlatformAdminSidebar currentPath={page.url.pathname} currentUser={data.currentUser} />
	<Sidebar.Inset class="min-w-0 bg-muted/30">
		<header class="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
			<Sidebar.Trigger class="-ml-1" />
			<div class="h-4 w-px bg-border" aria-hidden="true"></div>
			<div class="flex min-w-0 items-center gap-2 text-sm">
				<span class="hidden text-muted-foreground sm:inline">Platform administration</span>
				<span class="hidden text-muted-foreground sm:inline" aria-hidden="true">/</span>
				<span class="truncate font-medium">{currentSection}</span>
			</div>
		</header>

		<div class="min-w-0 flex-1">
			{@render children()}
		</div>
	</Sidebar.Inset>
</Sidebar.Provider>
