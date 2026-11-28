<script lang="ts">
	import { page } from '$app/state';
	import OrganizationAdminSidebar from '$lib/components/organization-admin-sidebar.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import * as m from '$lib/paraglide/messages';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const rootPath = $derived(`/o/${data.organization.slug}/admin`);
	const currentSection = $derived(
		page.url.pathname === rootPath
			? m.organization_admin_navigation_overview()
			: page.url.pathname.startsWith(`${rootPath}/conversations`)
				? m.organization_admin_navigation_conversations()
				: page.url.pathname.startsWith(`${rootPath}/members`)
					? m.organization_admin_navigation_members()
					: page.url.pathname.startsWith(`${rootPath}/sources`)
						? m.organization_sources_navigation()
						: page.url.pathname.startsWith(`${rootPath}/settings`)
							? m.organization_admin_navigation_settings()
							: m.organization_admin_chrome_description()
	);
</script>

<Sidebar.Provider>
	<OrganizationAdminSidebar
		currentPath={page.url.pathname}
		currentUser={data.currentUser}
		organization={data.organization}
		organizations={data.availableOrganizations}
		isPlatformAdministrator={data.isPlatformAdministrator}
		permissions={data.permissions}
	/>
	<Sidebar.Inset class="min-w-0 bg-background">
		<header class="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
			<Sidebar.Trigger class="-ml-1" />
			<div class="h-4 w-px bg-border" aria-hidden="true"></div>
			<div class="flex min-w-0 items-center gap-2 text-sm">
				<span class="hidden truncate text-muted-foreground sm:inline">{data.organization.name}</span
				>
				<span class="hidden text-muted-foreground sm:inline" aria-hidden="true">/</span>
				<span class="truncate font-medium">{currentSection}</span>
			</div>
		</header>

		<div class="min-w-0 flex-1">
			{@render children()}
		</div>
	</Sidebar.Inset>
</Sidebar.Provider>
