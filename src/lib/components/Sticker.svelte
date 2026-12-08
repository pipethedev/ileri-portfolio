<script lang="ts">
	import { untrack } from 'svelte';
	import { prefersReducedMotion } from '#lib/motion.ts';
	import { scroll } from '#lib/scroll.svelte.ts';

	/**
	 * A die-cut sticker. It is slapped on at load, wiggles under the pointer,
	 * and can be picked up and moved anywhere on the page.
	 */

	type Art = 'bolt' | 'ok' | 'lagos' | 'knight' | 'ball' | 'spoilers' | 'go' | 'ts' | 'photo';

	let {
		art,
		rotate = 0,
		delay = 0,
		depth = 0.07,
		src,
		text,
		class: className = ''
	}: {
		art: Art;
		/** Resting tilt in degrees. */
		rotate?: number;
		/** Entrance delay in ms. */
		delay?: number;
		/** How far it drifts against the scroll. Negative drifts the other way. */
		depth?: number;
		/** Image for the `photo` sticker. */
		src?: string;
		text?: string;
		/** Positioning classes; the sticker is absolutely positioned. */
		class?: string;
	} = $props();

	let x = $state(0);
	let y = $state(0);
	let held = $state(false);
	let grab = { px: 0, py: 0, x: 0, y: 0 };

	// Stickers float a little off the page: they drift against the scroll and
	// swing with its speed, then settle.
	let node: HTMLElement;
	let base = $state<number | null>(null);

	$effect(() => {
		if (prefersReducedMotion()) return;
		const measure = () => {
			const drift = Number(node.style.getPropertyValue('--drift').replace('px', '')) || 0;
			const rect = node.getBoundingClientRect();
			base = rect.top + rect.height / 2 + scrollY - drift - untrack(() => y);
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(document.body);
		return () => observer.disconnect();
	});

	// On narrow screens stickers sit right beside text, so they barely drift.
	const drift = $derived.by(() => {
		if (base === null) return 0;
		const limit = innerWidth < 1024 ? 5 : 22;
		return Math.max(-limit, Math.min(limit, (base - scroll.y - innerHeight / 2) * depth));
	});
	const swing = $derived(Math.max(-16, Math.min(16, scroll.velocity * 0.45)));

	function onpointerdown(event: PointerEvent) {
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		grab = { px: event.clientX, py: event.clientY, x, y };
		held = true;
	}

	function onpointermove(event: PointerEvent) {
		if (!held) return;
		x = grab.x + event.clientX - grab.px;
		y = grab.y + event.clientY - grab.py;
	}

	function release() {
		held = false;
	}
</script>

<div
	class="sticker {className}"
	class:held
	bind:this={node}
	style="--x: {x}px; --y: {y}px; --r: {rotate}deg; --d: {delay}ms; --drift: {drift}px; --swing: {swing}deg"
	aria-hidden="true"
	title={art === 'go' ? 'Go gopher by Renée French, CC BY 4.0' : undefined}
	{onpointerdown}
	{onpointermove}
	onpointerup={release}
	onpointercancel={release}
>
	<div class="slap">
		{#if art === 'bolt'}
			<svg width="46" height="58" viewBox="0 0 46 58">
				<path class="cut" d="M27 5 7 33h13l-4 20 23-30H25z" />
				<path d="M27 5 7 33h13l-4 20 23-30H25z" fill="#ffc531" stroke="#17160f" stroke-width="2" stroke-linejoin="round" />
			</svg>
		{:else if art === 'ok'}
			<svg width="84" height="38" viewBox="0 0 84 38">
				<rect class="cut-fill" x="1" y="1" width="82" height="36" rx="18" />
				<rect x="5" y="5" width="74" height="28" rx="14" fill="#1c9a52" />
				<circle cx="18" cy="19" r="3.5" fill="#b9f5cf" />
				<text x="27" y="23.5" class="mono" fill="#fff">200 OK</text>
			</svg>
		{:else if art === 'lagos'}
			<svg width="76" height="76" viewBox="0 0 76 76">
				<defs>
					<path id="lagos-ring" d="M38 38m-24 0a24 24 0 1 1 48 0a24 24 0 1 1-48 0" />
				</defs>
				<circle class="cut-fill" cx="38" cy="38" r="37" />
				<circle cx="38" cy="38" r="32" fill="none" stroke="#e2470d" stroke-width="1.5" stroke-dasharray="2 3" />
				<text class="ring" fill="#e2470d">
					<textPath href="#lagos-ring">{text}</textPath>
				</text>
				<g transform="translate(27 31)">
					<rect width="22" height="14" rx="2" fill="#fff" stroke="#17160f" stroke-width="1.2" />
					<path d="M1 1h6v12H1zM15 1h6v12h-6z" fill="#1c9a52" />
				</g>
			</svg>
		{:else if art === 'knight'}
			<svg width="50" height="50" viewBox="0 0 50 50">
				<rect class="cut-fill" x="1" y="1" width="48" height="48" rx="11" />
				<rect x="5" y="5" width="40" height="40" rx="7" fill="#17160f" />
				<path d="M5 25h20V5h13a7 7 0 0 1 7 7v13H25v20H12a7 7 0 0 1-7-7z" fill="#2b2a22" />
				<text x="25" y="37" text-anchor="middle" class="piece" fill="#f5f3ee">♞&#xFE0E;</text>
			</svg>
		{:else if art === 'ball'}
			<svg width="46" height="46" viewBox="0 0 46 46">
				<circle class="cut-fill" cx="23" cy="23" r="22" />
				<circle cx="23" cy="23" r="17.5" fill="#fff" stroke="#17160f" stroke-width="1.6" />
				<path d="m23 15.5 7 5.1-2.7 8.2h-8.6L16 20.600z" fill="#17160f" />
				<path
					d="M23 15.500V6M30 20.600l8.500-3M27.300 28.800l5.500 7.400M18.700 28.800l-5.500 7.400M16 20.600l-8.500-3"
					stroke="#17160f"
					stroke-width="1.6"
					stroke-linecap="round"
				/>
			</svg>
		{:else if art === 'go'}
			<!-- The Go gopher was designed by Renée French and is licensed CC BY 4.0. -->
			<svg width="58" height="70" viewBox="0 0 60 74">
				<g class="cut">
					<circle cx="13" cy="15" r="6.500" />
					<circle cx="47" cy="15" r="6.500" />
					<path d="M30 6c14 0 22 10 22 24v20c0 12-9 18-22 18S8 62 8 50V30C8 16 16 6 30 6z" />
					<ellipse cx="7" cy="43" rx="4.500" ry="3.500" />
					<ellipse cx="53" cy="43" rx="4.500" ry="3.500" />
					<ellipse cx="20" cy="68" rx="6" ry="3.500" />
					<ellipse cx="40" cy="68" rx="6" ry="3.500" />
				</g>
				<g stroke="#17160f" stroke-width="1.600" stroke-linejoin="round">
					<ellipse cx="20" cy="68" rx="6" ry="3.500" fill="#f6d2a2" />
					<ellipse cx="40" cy="68" rx="6" ry="3.500" fill="#f6d2a2" />
					<circle cx="13" cy="15" r="6.500" fill="#6ad7e5" />
					<circle cx="47" cy="15" r="6.500" fill="#6ad7e5" />
					<path
						d="M30 6c14 0 22 10 22 24v20c0 12-9 18-22 18S8 62 8 50V30C8 16 16 6 30 6z"
						fill="#6ad7e5"
					/>
					<ellipse cx="7" cy="43" rx="4.500" ry="3.500" fill="#f6d2a2" />
					<ellipse cx="53" cy="43" rx="4.500" ry="3.500" fill="#f6d2a2" />
					<circle cx="20" cy="25" r="9" fill="#fff" />
					<circle cx="40" cy="25" r="9" fill="#fff" />
					<rect x="27" y="38" width="6" height="6.500" rx="1.500" fill="#fff" />
					<ellipse cx="30" cy="37" rx="7" ry="4.500" fill="#f6d2a2" />
				</g>
				<circle cx="13" cy="15" r="2.800" fill="#3aa9b8" />
				<circle cx="47" cy="15" r="2.800" fill="#3aa9b8" />
				<circle cx="22.500" cy="26" r="3.400" fill="#17160f" />
				<circle cx="42.500" cy="26" r="3.400" fill="#17160f" />
				<circle cx="23.600" cy="24.800" r="1.100" fill="#fff" />
				<circle cx="43.600" cy="24.800" r="1.100" fill="#fff" />
				<ellipse cx="30" cy="34.200" rx="3.600" ry="2.400" fill="#17160f" />
			</svg>
		{:else if art === 'ts'}
			<svg width="46" height="46" viewBox="0 0 46 46">
				<rect class="cut-fill" x="1" y="1" width="44" height="44" rx="11" />
				<rect x="5" y="5" width="36" height="36" rx="7" fill="#3178c6" />
				<text x="37" y="36" text-anchor="end" class="lang" fill="#fff">TS</text>
			</svg>
		{:else if art === 'photo'}
			<span class="snap">
				<img {src} alt="" width="84" height="84" draggable="false" />
			</span>
		{:else if art === 'spoilers'}
			<svg width="104" height="50" viewBox="0 0 104 50">
				<path class="cut-fill" d="M17 2h70a15 15 0 0 1 15 15v8a15 15 0 0 1-15 15H38l-13 9 2-9H17A15 15 0 0 1 2 25v-8A15 15 0 0 1 17 2z" />
				<path d="M18 6h68a12 12 0 0 1 12 12v6a12 12 0 0 1-12 12H36.500L29 41.500l1.200-5.500H18A12 12 0 0 1 6 24v-6A12 12 0 0 1 18 6z" fill="#e2470d" />
				<text x="52" y="27.500" text-anchor="middle" class="hand" fill="#fff">{text}</text>
			</svg>
		{/if}
	</div>
</div>

<style>
	.sticker {
		position: absolute;
		z-index: 10;
		translate: var(--x) calc(var(--y) + var(--drift, 0px));
		rotate: calc(var(--r) + var(--swing, 0deg));
		cursor: grab;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.16)) drop-shadow(0 5px 9px rgb(0 0 0 / 0.12));
		transition:
			rotate 0.25s ease-out,
			scale 0.45s var(--ease-spring),
			filter 0.3s;
	}

	.sticker:hover {
		rotate: calc(var(--r) * -0.5);
		scale: 1.07;
	}

	/* Picked up: lifts off the page and casts a longer shadow. */
	.sticker.held {
		z-index: 20;
		cursor: grabbing;
		rotate: calc(var(--r) * 0.3);
		scale: 1.14;
		filter: drop-shadow(0 2px 2px rgb(0 0 0 / 0.14)) drop-shadow(0 16px 22px rgb(0 0 0 / 0.22));
	}

	svg {
		display: block;
		overflow: visible;
		pointer-events: none;
	}

	/* The white border left by the die-cut. */
	.cut {
		fill: #fff;
		stroke: #fff;
		stroke-width: 10;
		stroke-linejoin: round;
	}

	.cut-fill {
		fill: #fff;
	}

	g.cut * {
		fill: #fff;
		stroke: #fff;
		stroke-width: 9;
		stroke-linejoin: round;
	}

	.mono {
		font-family: var(--font-mono);
		font-size: 12.5px;
		font-weight: 600;
		letter-spacing: 0.02em;
	}

	.ring {
		font-family: var(--font-mono);
		font-size: 7.6px;
		font-weight: 600;
		letter-spacing: 0.13em;
	}

	/* A small print with a white border, like the photo booth kind. */
	.snap {
		display: block;
		padding: 5px 5px 16px;
		background: #fff;
		border-radius: 2px;
	}

	.snap img {
		display: block;
		width: 84px;
		height: 84px;
		object-fit: cover;
		pointer-events: none;
	}

	.lang {
		font-family: var(--font-sans);
		font-size: 17px;
		font-weight: 700;
		letter-spacing: -0.02em;
	}

	.piece {
		font-size: 30px;
	}

	.hand {
		font-family: var(--font-hand);
		font-size: 21px;
		font-weight: 700;
	}

	:global(.js) .slap {
		animation: slap 0.55s var(--ease-spring) backwards;
		animation-delay: calc(1100ms + var(--d));
	}

	@keyframes slap {
		from {
			opacity: 0;
			transform: scale(1.7) rotate(14deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.sticker {
			transition: none;
		}

		:global(.js) .slap {
			animation: none;
		}
	}
</style>
