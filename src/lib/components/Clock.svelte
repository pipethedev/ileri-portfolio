<script lang="ts">
	import { fly } from 'svelte/transition';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from '#lib/motion.ts';

	let {
		now,
		timeZone,
		label
	}: {
		/** Null until the page has mounted, so server and client markup agree. */
		now: Date | null;
		timeZone: string;
		label: string;
	} = $props();

	const format = $derived(
		new Intl.DateTimeFormat('en-GB', {
			timeZone,
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit',
			hour12: false
		})
	);

	const chars = $derived((now ? format.format(now) : '--:--:--').split(''));
	const roll = $derived(now && !prefersReducedMotion() ? 320 : 0);
</script>

<span class="inline-flex items-baseline gap-1.5 font-mono text-[11px] text-muted tabular-nums">
	<time datetime={now?.toISOString()} aria-label="Local time in {label}" class="inline-flex">
		{#each chars as char, i (i)}
			<span class="cell" class:sep={char === ':'}>
				{#key char}
					<span
						in:fly={{ y: 7, duration: roll, easing: cubicOut }}
						out:fly={{ y: -7, duration: roll, easing: cubicOut }}>{char}</span
					>
				{/key}
			</span>
		{/each}
	</time>
	<span class="text-faint">{label}</span>
</span>

<style>
	/* Stack the outgoing and incoming digit in one cell so they cross-roll. */
	.cell {
		display: inline-grid;
		width: 1ch;
		overflow: hidden;
		text-align: center;
	}

	.cell > span {
		grid-area: 1 / 1;
	}

	.sep {
		color: var(--faint);
	}
</style>
