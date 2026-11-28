<script lang="ts">
	import { Agentation } from 'sv-agentation';

	const workspaceRoot = import.meta.env.JUNO_WORKSPACE_ROOT ?? null;
</script>

<Agentation {workspaceRoot} />
