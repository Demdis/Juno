<script lang="ts">
	import { page } from '$app/state';
	import PlatformAdminSidebar from '$lib/components/platform-admin-sidebar.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar/index.js';
	import * as m from '$lib/paraglide/messages';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const navigation = $derived([
		{ href: '/admin/users', label: m.platform_admin_registered_users() },
		{ href: '/admin/organizations', label: m.platform_admin_organizations() },
		{ href: '/admin/applications', label: m.platform_admin_organization_requests() },
		{ href: '/admin/feedback', label: m.platform_admin_feedback() }
	]);

	const currentSection = $derived(
		navigation.find((item) => page.url.pathname.startsWith(item.href))?.label ??
			m.platform_admin_title()
	);
</script>

<Sidebar.Provider>
	<PlatformAdminSidebar
		currentPath={page.url.pathname}
		currentUser={data.currentUser}
		organizations={data.organizations}
	/>
	<Sidebar.Inset class="min-w-0 bg-background">
		<header class="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
			<Sidebar.Trigger class="-ml-1" />
			<div class="h-4 w-px bg-border" aria-hidden="true"></div>
			<div class="flex min-w-0 items-center gap-2 text-sm">
				<span class="hidden text-muted-foreground sm:inline">{m.platform_admin_title()}</span>
				<span class="hidden text-muted-foreground sm:inline" aria-hidden="true">/</span>
				<span class="truncate font-medium">{currentSection}</span>
			</div>
		</header>

		<div class="min-w-0 flex-1">
			{@render children()}
		</div>
	</Sidebar.Inset>
</Sidebar.Provider>
