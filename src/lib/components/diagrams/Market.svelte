<script lang="ts">
	import { untrack } from 'svelte';
	import { easeInOutCubic, prefersReducedMotion } from '#lib/motion.ts';

	/**
	 * A prediction market's probability, wandering, with your position on it.
	 * Drag the leverage: the same small move becomes a bigger swing, and the
	 * liquidation line climbs towards the price until one tick takes you out.
	 * Prices are simulated.
	 */

	let { active = false }: { active?: boolean } = $props();

	const COUNT = 44;
	const WIDTH = 320;
	const HEIGHT = 96;
	const HEAD_X = WIDTH - 12;
	const STEP = HEAD_X / (COUNT - 6);
	const TICK = 850;
	const LOW = 0.44;
	const HIGH = 0.76;

	// A fixed opening series, so the server and the browser draw the same line.
	const opening = Array.from({ length: COUNT }, (_, i) => {
		const wave = Math.sin(i * 0.55) * 0.035 + Math.sin(i * 0.21 + 1.3) * 0.05;
		return 0.6 + wave + (i / COUNT) * 0.02;
	});

	let series = $state.raw(opening);
	let pending = $state(opening[COUNT - 1]);
	let phase = $state(0);

	let leverage = $state(5);
	let entry = $state(0.58);
	let liquidated = $state(false);
	let wipeouts = $state(0);

	const next = (from: number) => {
		const drift = (0.6 - from) * 0.09;
		const noise = (Math.random() - 0.5) * 0.11;
		return Math.min(HIGH, Math.max(LOW, from + drift + noise));
	};

	$effect(() => {
		if (!active || prefersReducedMotion()) return;

		let ticked = performance.now();
		// Read without subscribing: this effect should only restart on `active`.
		pending = next(untrack(() => series[COUNT - 1]));

		let frame = requestAnimationFrame(function draw(now) {
			let elapsed = (now - ticked) / TICK;
			if (elapsed >= 1) {
				const landed = untrack(() => pending);
				series = [...untrack(() => series).slice(1), landed];
				pending = next(landed);
				ticked = now;
				elapsed = 0;
			}
			phase = elapsed;
			frame = requestAnimationFrame(draw);
		});

		return () => cancelAnimationFrame(frame);
	});

	const toY = (p: number) => HEIGHT - 8 - ((p - LOW) / (HIGH - LOW)) * (HEIGHT - 16);

	const price = $derived(series[COUNT - 1] + (pending - series[COUNT - 1]) * easeInOutCubic(phase));

	// Midpoint smoothing: the line bends through its points instead of kinking.
	const path = $derived.by(() => {
		const points = series.map((value, i) => [HEAD_X - (COUNT - 1 - i + phase) * STEP, toY(value)]);
		points.push([HEAD_X, toY(price)]);
		let d = `M${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
		for (let i = 1; i < points.length - 1; i++) {
			const midX = (points[i][0] + points[i + 1][0]) / 2;
			const midY = (points[i][1] + points[i + 1][1]) / 2;
			d += `Q${points[i][0].toFixed(1)} ${points[i][1].toFixed(1)} ${midX.toFixed(1)} ${midY.toFixed(1)}`;
		}
		return `${d}L${HEAD_X} ${toY(price).toFixed(1)}`;
	});

	// A long is wiped out once the price has fallen by about 1/leverage.
	const liquidation = $derived(entry * (1 - 0.9 / leverage));
	const pnl = $derived(((price - entry) / entry) * leverage * 100);
	const up = $derived(pnl >= 0);

	// Crossing the line closes the position; a new one opens at the going price.
	let reopen: ReturnType<typeof setTimeout>;

	$effect(() => {
		if (untrack(() => liquidated) || price > liquidation) return;
		liquidated = true;
		wipeouts += 1;
		reopen = setTimeout(() => {
			entry = Math.min(HIGH - 0.04, price + 0.03);
			liquidated = false;
		}, 1500);
	});

	$effect(() => () => clearTimeout(reopen));
</script>

<div>
	<div class="flex items-baseline justify-between font-mono text-[11px] tabular-nums">
		<span class="text-muted">YES <span class="text-ink">{(price * 100).toFixed(1)}¢</span></span>
		{#if liquidated}
			<span class="gone">liquidated</span>
		{:else}
			<span class="text-muted">
				{leverage}× long
				<span class="pnl" class:up>{up ? '+' : '−'}{Math.abs(pnl).toFixed(0)}%</span>
			</span>
		{/if}
	</div>

	<div class="chart-box" class:liquidated style="aspect-ratio: {WIDTH} / {HEIGHT}">
		<svg viewBox="0 0 {WIDTH} {HEIGHT}" preserveAspectRatio="none" class="chart" fill="none" aria-hidden="true">
			<defs>
				<linearGradient id="market-fill" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" stop-color="var(--ink)" stop-opacity="0.1" />
					<stop offset="1" stop-color="var(--ink)" stop-opacity="0" />
				</linearGradient>
			</defs>
			<path d="{path}V{HEIGHT}H0Z" fill="url(#market-fill)" />
			<line x1="0" x2={WIDTH} y1={toY(entry)} y2={toY(entry)} class="entry-line" vector-effect="non-scaling-stroke" />
			<line
				x1="0"
				x2={WIDTH}
				y1={toY(Math.max(LOW, liquidation))}
				y2={toY(Math.max(LOW, liquidation))}
				class="liq-line"
				vector-effect="non-scaling-stroke"
			/>
			<path d={path} class="price" vector-effect="non-scaling-stroke" />
		</svg>

		<span class="tag entry-tag" style="top: {(toY(entry) / HEIGHT) * 100}%">entry</span>
		<span class="tag liq-tag" style="top: {(toY(Math.max(LOW, liquidation)) / HEIGHT) * 100}%">
			liquidation
		</span>
		<span class="head" style="left: {(HEAD_X / WIDTH) * 100}%; top: {(toY(price) / HEIGHT) * 100}%"></span>
	</div>

	<div class="mt-3 flex items-center gap-3">
		<label class="flex flex-1 items-center gap-3 font-mono text-[11px] text-muted">
			<span class="flex-none">leverage</span>
			<input type="range" min="1" max="10" step="1" bind:value={leverage} style="--fill: {((leverage - 1) / 9) * 100}%" />
			<span class="w-7 flex-none text-right text-ink tabular-nums">{leverage}×</span>
		</label>
		<p class="nudge" aria-hidden="true">
			{wipeouts ? `wiped out ×${wipeouts}` : leverage < 9 ? 'push it to 10×' : 'hold on…'}
		</p>
	</div>
</div>

<style>
	.chart-box {
		position: relative;
		margin-top: 0.75rem;
		width: 100%;
		max-height: 120px;
		transition: opacity 0.3s;
	}

	.chart-box.liquidated {
		animation: shake 0.4s linear;
	}

	.chart {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		mask-image: linear-gradient(to right, transparent, #000 20%);
	}

	.price {
		stroke: var(--ink);
		stroke-width: 1.4;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	.entry-line {
		stroke: var(--faint);
		stroke-dasharray: 2 4;
	}

	.liq-line {
		stroke: var(--accent);
		stroke-dasharray: 5 4;
		opacity: 0.8;
		transition: opacity 0.3s;
	}

	.tag {
		position: absolute;
		left: 0;
		font-family: var(--font-mono);
		font-size: 9.5px;
		line-height: 1;
		translate: 0 -130%;
		color: var(--faint);
	}

	.liq-tag {
		left: auto;
		right: 0;
		translate: 0 30%;
		color: var(--accent);
	}

	.entry-tag,
	.liq-tag {
		transition: top 0.35s var(--ease-out-expo);
	}

	.head {
		position: absolute;
		width: 5px;
		height: 5px;
		border-radius: 50%;
		background: var(--accent);
		translate: -50% -50%;
		box-shadow: 0 0 12px 2px color-mix(in srgb, var(--accent) 60%, transparent);
	}

	.head::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background: var(--accent);
		animation: ping 1.8s var(--ease-out-expo) infinite;
	}

	.pnl {
		color: var(--accent);
		transition: color 0.4s;
	}

	.pnl.up {
		color: var(--live);
	}

	.gone {
		padding: 0.1rem 0.45rem;
		border-radius: 999px;
		background: var(--accent);
		color: #fff;
	}

	/* The slider is a physical one: a groove cut into the panel and a raised
	   knob that sits on its own edge and sinks when you grab it. */
	input[type='range'] {
		--groove: linear-gradient(to right, var(--ink) var(--fill), color-mix(in srgb, var(--ink) 14%, transparent) var(--fill));
		--edge: color-mix(in srgb, var(--ink) 50%, var(--paper));
		flex: 1;
		min-width: 0;
		height: 1.75rem;
		appearance: none;
		-webkit-appearance: none;
		background: transparent;
		cursor: grab;
	}

	input[type='range']:active {
		cursor: grabbing;
	}

	input[type='range']::-webkit-slider-runnable-track {
		height: 7px;
		border-radius: 4px;
		background: var(--groove);
		box-shadow:
			inset 0 1.5px 2px rgb(0 0 0 / 0.4),
			0 1px 0 rgb(255 255 255 / 0.12);
	}

	input[type='range']::-moz-range-track {
		height: 7px;
		border-radius: 4px;
		background: var(--groove);
		box-shadow:
			inset 0 1.5px 2px rgb(0 0 0 / 0.4),
			0 1px 0 rgb(255 255 255 / 0.12);
	}

	input[type='range']::-webkit-slider-thumb {
		-webkit-appearance: none;
		width: 20px;
		height: 20px;
		margin-top: -9.5px;
		border-radius: 50%;
		border: 0;
		background: radial-gradient(circle at 35% 30%, #fff, #e9e6dd 60%, #cfcbc0);
		box-shadow:
			0 4px 0 var(--edge),
			0 7px 9px -2px rgb(0 0 0 / 0.45),
			inset 0 -1px 1px rgb(0 0 0 / 0.12);
		transition:
			transform 0.08s ease-out,
			box-shadow 0.08s ease-out;
	}

	input[type='range']:hover::-webkit-slider-thumb {
		transform: translateY(-1px);
		box-shadow:
			0 5px 0 var(--edge),
			0 9px 11px -2px rgb(0 0 0 / 0.45),
			inset 0 -1px 1px rgb(0 0 0 / 0.12);
	}

	input[type='range']:active::-webkit-slider-thumb {
		transform: translateY(3px);
		box-shadow:
			0 1px 0 var(--edge),
			0 2px 3px -1px rgb(0 0 0 / 0.45),
			inset 0 -1px 1px rgb(0 0 0 / 0.12);
	}

	input[type='range']::-moz-range-thumb {
		width: 20px;
		height: 20px;
		border-radius: 50%;
		border: 0;
		background: radial-gradient(circle at 35% 30%, #fff, #e9e6dd 60%, #cfcbc0);
		box-shadow:
			0 4px 0 var(--edge),
			0 7px 9px -2px rgb(0 0 0 / 0.45);
	}

	input[type='range']:active::-moz-range-thumb {
		transform: translateY(3px);
		box-shadow: 0 1px 0 var(--edge);
	}

	.nudge {
		flex: none;
		font-family: var(--font-hand);
		font-size: 1.1rem;
		font-weight: 600;
		line-height: 1;
		color: var(--accent);
		rotate: -3deg;
	}

	@keyframes shake {
		20% {
			translate: -4px 0;
		}
		40% {
			translate: 4px 0;
		}
		60% {
			translate: -3px 0;
		}
		80% {
			translate: 2px 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.head::after,
		.chart-box.liquidated {
			animation: none;
		}
	}
</style>
