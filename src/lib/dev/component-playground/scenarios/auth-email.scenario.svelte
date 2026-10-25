<script module lang="ts">
	import { getScenarioDefinition } from '../catalog';

	export const scenario = getScenarioDefinition('auth-email');
</script>

<script lang="ts">
	import { renderAuthEmailHtml } from '$lib/auth-email-template';
	import PreviewSection from '../preview-section.svelte';

	let { state }: { state: string } = $props();

	const verifyCopy = {
		intro: 'Confirm that this email address belongs to you to finish creating your account.',
		action: 'Verify email address',
		url: 'https://juno.example/api/auth/verify-email?token=preview',
		expires: 'This verification link expires in one hour.',
		ignore: 'If you did not request this, you can ignore this email.'
	};

	const resetCopy = {
		intro: 'We received a request to reset the password for your Juno account.',
		action: 'Reset password',
		url: 'https://juno.example/auth/reset-password?token=preview',
		expires: 'This password reset link expires in one hour.',
		ignore: 'If you did not request this, you can ignore this email.'
	};

	const copy = $derived(state.startsWith('reset') ? resetCopy : verifyCopy);
	const colorScheme = $derived(state.endsWith('dark') ? 'dark' : 'light');
	const html = $derived(renderAuthEmailHtml(copy, colorScheme));
</script>

<PreviewSection id="email">
	<iframe
		title="Authentication email preview"
		class="h-full w-full border-0"
		sandbox="allow-same-origin"
		srcdoc={html}
	></iframe>
</PreviewSection>
