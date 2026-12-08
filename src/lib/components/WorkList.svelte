<script lang="ts">
	import { Spring } from 'svelte/motion';
	import type { Role } from '#lib/content-types.ts';
	import { reveal } from '#lib/actions/reveal.ts';
	import { prefersReducedMotion } from '#lib/motion.ts';
	import Deploy from './diagrams/Deploy.svelte';
	import Ledger from './diagrams/Ledger.svelte';
	import Market from './diagrams/Market.svelte';
	import gb from 'flag-icons/flags/4x3/gb.svg';
	import ng from 'flag-icons/flags/4x3/ng.svg';
	import sg from 'flag-icons/flags/4x3/sg.svg';
	import us from 'flag-icons/flags/4x3/us.svg';

	let { roles }: { roles: Role[] } = $props();

	const diagrams = { deploy: Deploy, ledger: Ledger, market: Market };
	const flags: Record<string, string> = { gb, ng, sg, us };

	let open = $state<Record<number, boolean>>({});
	let touched = false;

	// One highlight for the whole list; it glides to whichever row has the pointer.
	const pill = new Spring({ y: 0, height: 0 }, { stiffness: 0.2, damping: 0.74 });
	let hovered = $state(-1);

	function track(index: number, row: HTMLElement) {
		const instant = hovered === -1 || prefersReducedMotion();
		pill.set({ y: row.offsetTop, height: row.offsetHeight }, { instant });
		hovered = index;
	}

	function toggle(index: number) {
		touched = true;
		open[index] = !open[index];
	}

	// Open the first expandable row once the list has arrived, so the detail
	// underneath is discovered without being hunted for.
	$effect(() => {
		const first = roles.findIndex((role) => role.summary);
		if (first === -1) return;
		let timer: ReturnType<typeof setTimeout>;
		const start = () => {
			timer = setTimeout(() => {
				if (!touched) open[first] = true;
			}, 1500);
		};

		// Wait for the paper intro, if it is playing.
		if (document.documentElement.classList.contains('intro-on')) {
			addEventListener('intro:done', start, { once: true });
		} else {
			start();
		}

		return () => {
			clearTimeout(timer);
			removeEventListener('intro:done', start);
		};
	});
</script>

{#snippet line(role: Role, kind: 'expand' | 'link' | 'plain', isOpen: boolean)}
	{@const [country, arrangement] = role.location.split(' · ')}
	{@const flag = role.country ? flags[role.country] : undefined}
	<span class="flex items-center gap-2.5 font-medium text-ink">
		<span class="logo" aria-hidden="true">
			{#if role.logo}
				<img src={role.logo} alt="" width="20" height="20" loading="lazy" />
			{:else}
				{role.company[0]}
			{/if}
		</span>
		{role.company}
	</span>
	<span class="col-span-2 row-start-2 pl-[30px] text-muted sm:col-span-1 sm:row-start-auto sm:pl-0">
		{role.role}<span class="whitespace-nowrap text-faint"
			><span class="mx-1.5">·</span>{role.type}</span
		>
	</span>
	<span class="flex items-center justify-end gap-3 font-mono text-[11px] text-faint">
		<span class="flex items-center gap-1.5">
			{#if flag}<img class="flag" src={flag} alt="" width="16" height="12" loading="lazy" />{/if}
			<!-- Country at rest; the working arrangement rolls in under the pointer. -->
			<span class="swap">
				<span>{role.period ?? country}</span>
				{#if arrangement}<span aria-hidden="true">{arrangement}</span>{/if}
			</span>
		</span>
		<span class="sr-only">{arrangement}</span>
		{#if kind === 'expand'}
			<span class="plus" class:open={isOpen} aria-hidden="true"></span>
		{:else if kind === 'link'}
			<span class="out" aria-hidden="true">↗</span>
		{:else}
			<span class="w-[9px]"></span>
		{/if}
	</span>
{/snippet}

<ul
	use:reveal
	class="stagger relative -mx-3"
	class:dimmed={hovered !== -1}
	onpointerleave={() => (hovered = -1)}
>
	<li
		aria-hidden="true"
		class="pointer-events-none absolute inset-x-0 top-0 rounded-lg bg-wash transition-opacity duration-300"
		style="transform: translateY({pill.current.y}px); height: {pill.current.height}px; opacity: {hovered ===
		-1
			? 0
			: 1}"
	></li>

	{#each roles as role, i (role._key)}
		{@const expandable = Boolean(role.summary)}
		{@const isOpen = Boolean(open[i])}
		{@const Diagram = role.diagram ? diagrams[role.diagram] : null}

		<li class="row" class:current={hovered === i} style="--i: {i}">
			<div class="stagger-item">
				{#if expandable}
					<button
						type="button"
						class="line"
						aria-expanded={isOpen}
						aria-controls="role-{i}"
						onclick={() => toggle(i)}
						onpointerenter={(e) => track(i, e.currentTarget)}
						onfocus={(e) => track(i, e.currentTarget)}
						onblur={() => (hovered = -1)}
					>
						{@render line(role, 'expand', isOpen)}
					</button>

					<div id="role-{i}" class="drawer" class:open={isOpen} inert={!isOpen}>
						<div class="min-h-0 overflow-hidden">
							<div class="detail px-3 pt-2 pb-7">
								<p class="max-w-[52ch] text-pretty text-muted">{role.summary}</p>

								{#if Diagram}
									<figure class="mt-5 rounded-xl border border-line bg-wash/60 px-4 pt-4 pb-3.5 dark:border-transparent dark:bg-wash">
										<Diagram active={isOpen} />
										{#if role.caption}
											<figcaption
												class="mt-3.5 border-t border-line pt-3 font-mono text-[11px] text-faint dark:border-transparent dark:pt-1"
											>
												{role.caption}
											</figcaption>
										{/if}
									</figure>
								{/if}

								<p class="mt-4 flex items-center justify-between gap-4 text-[13px]">
									{#if role.url}
										<a class="link" href={role.url} target="_blank" rel="noreferrer">
											{new URL(role.url).hostname}<span class="arrow" aria-hidden="true">↗</span>
										</a>
									{/if}
									<span class="font-mono text-[11px] text-faint">{role.location}</span>
								</p>
							</div>
						</div>
					</div>
				{:else if role.url}
					<a
						class="line"
						href={role.url}
						target="_blank"
						rel="noreferrer"
						onpointerenter={(e) => track(i, e.currentTarget)}
						onfocus={(e) => track(i, e.currentTarget)}
						onblur={() => (hovered = -1)}
					>
						{@render line(role, 'link', false)}
					</a>
				{:else}
					<div class="line" role="presentation" onpointerenter={(e) => track(i, e.currentTarget)}>
						{@render line(role, 'plain', false)}
					</div>
				{/if}
			</div>
		</li>
	{/each}
</ul>

<style>
	.line {
		position: relative;
		display: grid;
		grid-template-columns: 1fr auto;
		align-items: center;
		column-gap: 1rem;
		width: 100%;
		padding: 0.6rem 0.75rem;
		text-align: left;
		border-radius: 0.5rem;
	}

	@media (min-width: 640px) {
		.line {
			grid-template-columns: 9.25rem 1fr auto;
		}
	}

	/* Rows that aren't under the pointer step back a little. */
	.row {
		transition: opacity 0.35s var(--ease-out-expo);
	}

	@media (hover: hover) {
		.dimmed .row:not(.current) {
			opacity: 0.5;
		}
	}

	/* Company marks sit on a white tile so they read the same in both themes. */
	.logo {
		display: grid;
		place-items: center;
		flex: none;
		width: 20px;
		height: 20px;
		overflow: hidden;
		border-radius: 6px;
		background: #fff;
		box-shadow: 0 0 0 1px var(--line);
		font-family: var(--font-mono);
		font-size: 10px;
		font-weight: 600;
		color: #17160f;
		transition:
			rotate 0.5s var(--ease-spring),
			scale 0.5s var(--ease-spring);
	}

	.logo img {
		width: 100%;
		height: 100%;
		object-fit: contain;
	}

	.flag {
		flex: none;
		width: 16px;
		height: 12px;
		border-radius: 2.5px;
		box-shadow: 0 0 0 1px var(--line);
		object-fit: cover;
	}

	.out {
		width: 9px;
		font-size: 11px;
		line-height: 1;
		color: var(--muted);
		transition:
			translate 0.4s var(--ease-out-expo),
			color 0.3s;
	}

	@media (hover: hover) {
		.current .logo {
			rotate: -6deg;
			scale: 1.12;
		}

		.current .out {
			translate: 2px -2px;
			color: var(--accent);
		}
	}

	.swap {
		display: inline-grid;
		justify-items: start;
		overflow: hidden;
	}

	.swap > span {
		grid-area: 1 / 1;
		transition:
			translate 0.45s var(--ease-out-expo),
			opacity 0.3s;
	}

	.swap > span:nth-child(2) {
		translate: 0 110%;
		opacity: 0;
	}

	@media (hover: hover) {
		.current .swap > span:first-child:not(:only-child) {
			translate: 0 -110%;
			opacity: 0;
		}

		.current .swap > span:nth-child(2) {
			translate: 0 0;
			opacity: 1;
			color: var(--muted);
		}
	}

	.plus {
		position: relative;
		width: 9px;
		height: 9px;
		color: var(--muted);
		transition:
			rotate 0.3s var(--ease-out-expo),
			color 0.2s;
	}

	.plus::before,
	.plus::after {
		content: '';
		position: absolute;
		inset: 4px 0 auto 0;
		height: 1px;
		background: currentColor;
		transition: scale 0.5s var(--ease-out-expo);
	}

	.plus::after {
		rotate: 90deg;
	}

	.plus.open {
		rotate: 180deg;
		color: var(--accent);
	}

	.plus.open::after {
		scale: 0 1;
	}

	/* Animating the grid track lets the drawer open to its natural height. */
	.drawer {
		display: grid;
		grid-template-rows: 0fr;
		transition: grid-template-rows 0.34s cubic-bezier(0.3, 0.9, 0.3, 1);
	}

	.drawer.open {
		grid-template-rows: 1fr;
	}

	.detail {
		opacity: 0;
		filter: blur(3px);
		translate: 0 -4px;
		transition:
			opacity 0.16s ease-out,
			filter 0.16s ease-out,
			translate 0.16s ease-out;
	}

	.drawer.open .detail {
		opacity: 1;
		filter: none;
		translate: 0 0;
		transition-duration: 0.3s;
		transition-delay: 0.04s;
	}

	@media (prefers-reduced-motion: reduce) {
		.swap > span,
		.logo,
		.out,
		.drawer,
		.detail,
		.plus,
		.plus::before,
		.plus::after {
			transition: none;
		}

		.detail {
			filter: none;
			translate: 0 0;
		}
	}
</style>
