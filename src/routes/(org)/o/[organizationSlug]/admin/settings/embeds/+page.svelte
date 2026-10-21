<script lang="ts">
	import * as m from '$lib/paraglide/messages';
</script>

<!-- The server redirects historical setup URLs. No setup controls remain. -->
<svelte:head><title>{m.conversation_admin_distribution_retired_title()}</title></svelte:head>
<p>{m.conversation_admin_distribution_retired_description()}</p>
