<script lang="ts">
	import { page } from '$app/state';
	import AccountSidebar from '$lib/components/account-sidebar.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import type { LayoutProps } from './$types';

	let { children, data }: LayoutProps = $props();

	const sections = [
		{ path: '/account', label: 'Overview', exact: true },
		{ path: '/account/settings', label: 'Settings', exact: false },
		{ path: '/account/organizations/new', label: 'Create organization', exact: false },
		{ path: '/account/organization-applications', label: 'Applications', exact: false }
	] as const;
	const currentSection = $derived(
		sections.find((section) =>
			section.exact
				? page.url.pathname === section.path
				: page.url.pathname.startsWith(section.path)
		)?.label ?? 'Account'
	);
</script>

<Sidebar.Provider>
	<AccountSidebar
		currentPath={page.url.pathname}
		currentUser={data.currentUser}
		canCreateOrganizationApplication={data.canCreateOrganizationApplication}
		isPlatformAdministrator={data.isPlatformAdministrator}
		organizations={data.organizations}
	/>
	<Sidebar.Inset class="min-w-0 bg-muted/30">
		<header class="flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
			<Sidebar.Trigger class="-ml-1" />
			<div class="h-4 w-px bg-border" aria-hidden="true"></div>
			<div class="flex min-w-0 items-center gap-2 text-sm">
				<span class="hidden text-muted-foreground sm:inline">Account</span>
				<span class="hidden text-muted-foreground sm:inline" aria-hidden="true">/</span>
				<span class="truncate font-medium">{currentSection}</span>
			</div>
		</header>
		<div class="min-w-0 flex-1">
			{@render children()}
		</div>
	</Sidebar.Inset>
</Sidebar.Provider>
