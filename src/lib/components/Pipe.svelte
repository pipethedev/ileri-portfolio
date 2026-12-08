<script lang="ts">
	import { Spring } from 'svelte/motion';
	import { prefersReducedMotion } from '#lib/motion.ts';
	import { scroll } from '#lib/scroll.svelte.ts';

	/**
	 * The route down the page: a pencil line that wanders through the left
	 * margin, calling at each section. A paper plane flies it as you scroll,
	 * inking the line behind it and waking each stop as it passes.
	 * Sections opt in with `data-pipe-node="name"`.
	 */

	const WIDTH = 96;
	const MID = WIDTH / 2;

	let host: HTMLElement;
	let line = $state<SVGPathElement>();
	let d = $state('');
	let height = $state(0);
	let total = $state(0);
	let stops = $state<{ y: number; at: number; name: string }[]>([]);
	let ready = $state(false);
	// Where on the page (in scroll terms) the route starts and ends.
	let span = $state({ from: 0, to: 1 });

	const flown = new Spring(0, { stiffness: 0.09, damping: 0.6 });

	$effect(() => {
		const parent = host.parentElement!;

		// Sum offsets up to the host; unlike getBoundingClientRect this ignores
		// the transforms that entrance animations apply.
		const offsetWithin = (el: HTMLElement) => {
			let top = el.offsetHeight / 2;
			let node: HTMLElement | null = el;
			while (node && node !== parent) {
				top += node.offsetTop;
				node = node.offsetParent as HTMLElement | null;
			}
			return top;
		};

		const measure = () => {
			const marks = [...parent.querySelectorAll<HTMLElement>('[data-pipe-node]')].map((el) => ({
				y: offsetWithin(el),
				name: el.dataset.pipeNode ?? ''
			}));
			const end = parent.querySelector<HTMLElement>('[data-pipe-end]');
			const ys = [...marks.map((mark) => mark.y), end ? offsetWithin(end) : parent.offsetHeight];
			if (ys.length < 2) return;

			// Between stops the line swings out to one side and back, wider on
			// long stretches, with a loop thrown in where there is room.
			let path = `M${MID} ${ys[0]}`;
			for (let i = 1; i < ys.length; i++) {
				const from = ys[i - 1];
				const gap = ys[i] - from;
				const side = i % 2 ? -1 : 1;
				const swing = Math.min(30, 10 + gap * 0.05) * side;

				if (gap > 420) {
					const loopAt = from + gap * 0.5;
					path += ` C${MID + swing * 1.5} ${from + gap * 0.16} ${MID + swing * 1.5} ${loopAt - 70} ${MID + swing * 0.3} ${loopAt - 26}`;
					// the loop: out, over the top, and back through itself
					path += ` c${-side * 26} 22 ${-side * 30} -34 ${-side * 2} -34 c${side * 30} 0 ${side * 22} 50 ${-side * 8} 66`;
					path += ` C${MID - swing * 1.4} ${loopAt + 90} ${MID - swing * 1.3} ${ys[i] - gap * 0.16} ${MID} ${ys[i]}`;
				} else {
					path += ` C${MID + swing * 1.5} ${from + gap * 0.3} ${MID - swing * 1.5} ${from + gap * 0.7} ${MID} ${ys[i]}`;
				}
			}

			d = path;
			height = parent.offsetHeight;

			// The plane sets off when the first stop reaches mid-screen and lands
			// as the page runs out.
			const top = parent.getBoundingClientRect().top + scrollY;
			const max = document.documentElement.scrollHeight - innerHeight;
			span = { from: Math.max(0, top + ys[0] - innerHeight * 0.5), to: Math.max(1, max) };

			queueMicrotask(() => {
				if (!line) return;
				total = line.getTotalLength();
				// How far along the line each stop is, found by walking it.
				stops = marks.map((mark) => {
					let low = 0;
					let high = total;
					for (let i = 0; i < 18; i++) {
						const mid = (low + high) / 2;
						if (line!.getPointAtLength(mid).y < mark.y) low = mid;
						else high = mid;
					}
					return { ...mark, at: low };
				});
				ready = true;
			});
		};

		const observer = new ResizeObserver(measure);
		observer.observe(parent);
		observer.observe(document.body);
		return () => observer.disconnect();
	});

	// The plane's place on the line follows the page's scroll.
	$effect(() => {
		const along = Math.min(1, Math.max(0, (scroll.y - span.from) / (span.to - span.from)));
		flown.set(along * total, { instant: prefersReducedMotion() });
	});

	const plane = $derived.by(() => {
		if (!line || !total) return { x: MID, y: 0, angle: 90 };
		const at = Math.min(total, Math.max(0, flown.current));
		const here = line.getPointAtLength(at);
		const ahead = line.getPointAtLength(Math.min(total, at + 6));
		const behind = line.getPointAtLength(Math.max(0, at - 6));
		return {
			x: here.x,
			y: here.y,
			angle: (Math.atan2(ahead.y - behind.y, ahead.x - behind.x) * 180) / Math.PI
		};
	});
</script>

<div
	bind:this={host}
	aria-hidden="true"
	class="route pointer-events-none absolute top-0 hidden lg:block"
	class:ready
	style="left: {-64 - MID}px; width: {WIDTH}px; height: {height}px"
>
	<svg width={WIDTH} {height} viewBox="0 0 {WIDTH} {height}" fill="none">
		<!-- the pencilled route, then the inked stretch already flown -->
		<path {d} class="pencil" />
		<path
			bind:this={line}
			{d}
			class="ink"
			stroke-dasharray={total || 1}
			stroke-dashoffset={Math.max(0, total - flown.current)}
		/>

		{#each stops as stop (stop.name)}
			<g class="stop" class:passed={flown.current >= stop.at - 2} transform="translate({MID} {stop.y})">
				<circle r="4.500" />
			</g>
		{/each}

		<g transform="translate({plane.x} {plane.y}) rotate({plane.angle})">
			<g class="plane">
				<path d="M11 0-8-8-4 0-8 8z" class="wing" />
				<path d="M11 0-4 0-8 8z" class="fold" />
			</g>
		</g>
	</svg>

	{#each stops as stop (stop.name)}
		<span class="name" class:passed={flown.current >= stop.at - 2} style="top: {stop.y}px">
			{stop.name}
		</span>
	{/each}
</div>

<style>
	.route {
		opacity: 0;
		transition: opacity 1.2s var(--ease-out-expo) 0.9s;
	}

	:global(html:not(.intro-on)) .route.ready {
		opacity: 1;
	}

	svg {
		display: block;
		overflow: visible;
	}

	.pencil {
		stroke: var(--faint);
		stroke-width: 1.2;
		stroke-linecap: round;
		stroke-dasharray: 1 7;
	}

	.ink {
		stroke: var(--ink);
		stroke-width: 1.4;
		stroke-linecap: round;
	}

	.stop circle {
		fill: var(--paper);
		stroke: var(--faint);
		stroke-width: 1.2;
		transition:
			fill 0.4s,
			stroke 0.4s,
			scale 0.55s var(--ease-spring);
	}

	.stop.passed circle {
		fill: var(--accent);
		stroke: var(--accent);
		scale: 1.25;
	}

	.wing {
		fill: var(--paper);
		stroke: var(--ink);
		stroke-width: 1.3;
		stroke-linejoin: round;
	}

	.fold {
		fill: var(--ink);
		opacity: 0.16;
	}

	/* A little bob, so it is flying and not sliding. */
	.plane {
		animation: bob 1.6s ease-in-out infinite alternate;
	}

	@keyframes bob {
		from {
			transform: translateY(-1.6px) rotate(-3deg);
		}
		to {
			transform: translateY(1.6px) rotate(3deg);
		}
	}

	/* Each stop's name is pencilled in until the plane has been through. */
	.name {
		position: absolute;
		right: calc(50% + 16px);
		font-family: var(--font-hand);
		font-size: 1.05rem;
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
		color: var(--faint);
		translate: 0 -55%;
		rotate: -4deg;
		transform-origin: 100% 50%;
		transition:
			color 0.4s,
			scale 0.55s var(--ease-spring);
	}

	.name.passed {
		color: var(--ink);
		scale: 1.12;
	}

	@media (prefers-reduced-motion: reduce) {
		.plane {
			animation: none;
		}
	}
</style>
