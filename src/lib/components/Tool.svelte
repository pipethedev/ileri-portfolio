<script lang="ts">
	import type { Tool } from '#lib/content-types.ts';
	import { icons, isExtreme } from '#lib/icons.ts';

	let { tool }: { tool: Tool } = $props();

	const icon = $derived(tool.icon ? icons[tool.icon] : undefined);
	const brand = $derived(icon && !isExtreme(icon.hex) ? `#${icon.hex}` : 'var(--ink)');
</script>

<span class="tool" style="--brand: {brand}">
	{#if icon}
		<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
			<path d={icon.path} fill="currentColor" />
		</svg>
	{:else}
		<span class="marker" aria-hidden="true"></span>
	{/if}
	{tool.name}
</span>

<style>
	.tool {
		display: inline-flex;
		align-items: center;
		gap: 0.45rem;
		padding: 0.28rem 0.65rem 0.28rem 0.55rem;
		border: 1px solid var(--line);
		border-radius: 999px;
		font-size: 13px;
		line-height: 1.3;
		transition:
			translate 0.4s var(--ease-spring),
			border-color 0.3s,
			background-color 0.3s;
	}

	svg,
	.marker {
		flex: none;
		color: var(--muted);
		transition:
			color 0.3s,
			rotate 0.5s var(--ease-spring),
			scale 0.5s var(--ease-spring);
	}

	.marker {
		width: 8px;
		height: 8px;
		margin: 0 3px;
		border: 1.5px solid currentColor;
		border-radius: 50%;
	}

	/* The mark takes its brand colour and gives a small nod. */
	.tool:hover {
		translate: 0 -2px;
		border-color: color-mix(in srgb, var(--brand) 45%, var(--line));
		background: color-mix(in srgb, var(--brand) 7%, transparent);
	}

	.tool:hover svg,
	.tool:hover .marker {
		color: var(--brand);
		rotate: -8deg;
		scale: 1.15;
	}

	@media (prefers-reduced-motion: reduce) {
		.tool,
		svg,
		.marker {
			transition: none;
		}

		.tool:hover {
			translate: 0 0;
		}

		.tool:hover svg,
		.tool:hover .marker {
			rotate: 0deg;
			scale: 1;
		}
	}
</style>
