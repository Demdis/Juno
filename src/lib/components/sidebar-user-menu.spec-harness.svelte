<script lang="ts">
	import SidebarUserMenu from '$lib/components/sidebar-user-menu.svelte';
	import * as Sidebar from '$lib/components/ui/sidebar';
	import type { ComponentProps } from 'svelte';

	let { ...props }: ComponentProps<typeof SidebarUserMenu> = $props();
</script>

<Sidebar.Provider>
	<SidebarUserMenu {...props} />
</Sidebar.Provider>
