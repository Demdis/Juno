<script lang="ts">
	import OrganizationAdminSidebar from '$lib/components/organization-admin-sidebar.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import type { ComponentProps } from 'svelte';

	let { ...props }: ComponentProps<typeof OrganizationAdminSidebar> = $props();
</script>

<Sidebar.Provider>
	<OrganizationAdminSidebar {...props} />
</Sidebar.Provider>
