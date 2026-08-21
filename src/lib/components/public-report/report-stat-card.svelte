<script lang="ts">
	let {
		value,
		label,
		tone = 'green'
	}: {
		value: string;
		label: string;
		tone?: 'green' | 'orange' | 'blue' | 'rose';
	} = $props();

	const colors = {
		green: { background: '#d7e6d1', wave: '#afc9a9' },
		orange: { background: '#f6d4a9', wave: '#dfb782' },
		blue: { background: '#c6dce7', wave: '#91b8ca' },
		rose: { background: '#e6c2bd', wave: '#c99591' }
	} as const;
	const palette = $derived(colors[tone]);
</script>

<article
	data-slot="report-stat-card"
	class="relative isolate min-h-36 overflow-hidden rounded-[18px] border border-black/5 px-5 py-6 text-center shadow-[0_8px_24px_#183a2a0a]"
	style:background-color={palette.background}
>
	<div class="relative z-10 flex flex-col items-center gap-1">
		<p
			class="text-4xl leading-none font-semibold tracking-tight text-foreground tabular-nums sm:text-[42px]"
		>
			{value}
		</p>
		<p class="text-sm leading-5 text-foreground/75">{label}</p>
	</div>
	<svg
		class="absolute inset-x-0 bottom-0 h-11 w-full"
		viewBox="0 0 240 44"
		preserveAspectRatio="none"
		aria-hidden="true"
	>
		<path
			d="M0 10C25 21 38 39 68 35C94 32 97 18 123 25C147 32 164 17 186 25C211 34 222 28 240 10V44H0Z"
			fill={palette.wave}
		/>
	</svg>
</article>
