<script lang="ts">
	import { Badge } from '$lib/components/ui/badge';
	import type { PlatformFeedbackStatus } from '$lib/feedback/types';
	import * as m from '$lib/paraglide/messages';

	let { status }: { status: PlatformFeedbackStatus } = $props();
</script>

{#if status === 'done'}
	<Badge variant="default">{m.platform_admin_feedback_status_done()}</Badge>
{:else if status === 'rejected'}
	<Badge variant="destructive">{m.platform_admin_feedback_status_rejected()}</Badge>
{:else}
	<Badge variant="outline">{m.platform_admin_feedback_status_open()}</Badge>
{/if}
