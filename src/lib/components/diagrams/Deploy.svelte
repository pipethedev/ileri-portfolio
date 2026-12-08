<script lang="ts">
	import { untrack } from 'svelte';
	import { fly } from 'svelte/transition';
	import { prefersReducedMotion } from '#lib/motion.ts';

	/**
	 * A deploy you can break. Pushing builds the app and places instances in
	 * three regions; clicking a healthy instance kills it, and the scheduler
	 * notices and puts a replacement where it was.
	 */

	let { active = false }: { active?: boolean } = $props();

	type Health = 'empty' | 'starting' | 'healthy' | 'dead';

	const regions = ['Lagos', 'Frankfurt', 'Singapore'];
	const PER_REGION = 3;

	let build = $state(0);
	let phase = $state<'idle' | 'building' | 'placing' | 'live'>('idle');
	let instances = $state<Health[]>(Array(regions.length * PER_REGION).fill('empty'));
	let log = $state('$ git push origin main');
	let kills = $state(0);

	let timers: ReturnType<typeof setTimeout>[] = [];
	const after = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));
	const clear = () => {
		timers.forEach(clearTimeout);
		timers = [];
	};

	const name = (index: number) =>
		`${regions[Math.floor(index / PER_REGION)].toLowerCase().slice(0, 3)}-${(index % PER_REGION) + 1}`;

	function start(index: number, delay: number) {
		after(delay, () => (instances[index] = 'starting'));
		after(delay + 650, () => {
			instances[index] = 'healthy';
			if (instances.every((state) => state === 'healthy')) {
				phase = 'live';
				log = `live · ${instances.length}/${instances.length} healthy · 200 OK`;
			}
		});
	}

	function deploy() {
		clear();
		const quick = prefersReducedMotion();
		phase = 'building';
		build = 0;
		kills = 0;
		instances = instances.map(() => 'empty');
		log = '$ git push origin main';

		const steps = ['cloning', 'installing · cache hit', 'building image', 'pushing layers'];
		steps.forEach((step, i) =>
			after(quick ? 0 : 350 + i * 420, () => {
				build = (i + 1) / steps.length;
				log = step;
			})
		);

		after(quick ? 0 : 350 + steps.length * 420, () => {
			phase = 'placing';
			log = 'scheduling across 3 regions';
			instances.forEach((_, i) => start(i, quick ? 0 : 120 + i * 170));
		});
	}

	function kill(index: number) {
		if (instances[index] !== 'healthy') return;
		kills += 1;
		instances[index] = 'dead';
		phase = 'placing';
		log = `${name(index)} lost · rescheduling`;
		after(700, () => (log = `${name(index)} replaced`));
		start(index, 700);
	}

	$effect(() => {
		// Restart only when the drawer opens, not on every state change inside.
		if (active) untrack(deploy);
		return clear;
	});

	const healthy = $derived(instances.filter((state) => state === 'healthy').length);
</script>

<div>
	<div class="flex items-center justify-between gap-3">
		<div class="bar" aria-hidden="true"><span style="scale: {build} 1"></span></div>
		<button type="button" class="again" onclick={deploy}>
			<span aria-hidden="true">↻</span> deploy again
		</button>
	</div>

	<div class="mt-4 grid grid-cols-3 gap-2.5">
		{#each regions as region, r (region)}
			<div class="region">
				<p class="flex items-baseline justify-between font-mono text-[10px] text-faint">
					{region}
					<span class="tabular-nums">
						{instances.slice(r * PER_REGION, (r + 1) * PER_REGION).filter((s) => s === 'healthy').length}/{PER_REGION}
					</span>
				</p>
				<div class="mt-2 flex gap-1.5">
					{#each { length: PER_REGION } as _, i (i)}
						{@const index = r * PER_REGION + i}
						<button
							type="button"
							class="instance {instances[index]}"
							aria-label="Instance {name(index)}: {instances[index]}. Click to kill it."
							disabled={instances[index] !== 'healthy'}
							onclick={() => kill(index)}
						></button>
					{/each}
				</div>
			</div>
		{/each}
	</div>

	<div class="mt-4 flex items-center justify-between gap-3">
		<p class="grid h-4 min-w-0 flex-1 overflow-hidden font-mono text-[11px] text-muted" aria-live="polite">
			{#key log}
				<span class="col-start-1 row-start-1 truncate" in:fly={{ y: 8, duration: 220 }} out:fly={{ y: -8, duration: 160 }}>
					{log}
				</span>
			{/key}
		</p>
		<p class="nudge" class:show={phase === 'live' || kills > 0} aria-hidden="true">
			{kills === 0 ? 'go on, kill one' : kills < 3 ? 'it comes back' : `${healthy} up. keep trying`}
		</p>
	</div>
</div>

<style>
	.bar {
		flex: 1;
		height: 3px;
		border-radius: 2px;
		background: var(--line);
		overflow: hidden;
	}

	.bar span {
		display: block;
		height: 100%;
		background: var(--ink);
		transform-origin: 0 50%;
		transition: scale 0.4s var(--ease-out-expo);
	}

	.again {
		flex: none;
		font-family: var(--font-mono);
		font-size: 10px;
		color: var(--muted);
		padding: 0.2rem 0.5rem;
		border: 1px solid var(--line);
		border-radius: 999px;
		transition:
			color 0.3s,
			border-color 0.3s,
			background-color 0.3s;
	}

	.again {
		background: var(--paper);
		box-shadow: 0 2.5px 0 var(--line);
		translate: 0 -1px;
		transition:
			color 0.3s,
			translate 0.08s ease-out,
			box-shadow 0.08s ease-out;
	}

	.again:hover {
		color: var(--ink);
		translate: 0 -2px;
		box-shadow: 0 3.5px 0 var(--line);
	}

	/* Pressed: it sinks onto its own edge. */
	.again:active {
		translate: 0 1.5px;
		box-shadow: 0 0 0 var(--line);
	}

	.again span {
		display: inline-block;
		transition: rotate 0.4s var(--ease-out-expo);
	}

	.again:active span {
		rotate: 180deg;
	}

	/* No outlines in the dark: panels are told apart by tone alone. */
	:global([data-theme='dark']) .again {
		border-color: transparent;
		background: var(--wash);
		box-shadow: 0 2.5px 0 rgb(0 0 0 / 0.5);
	}

	:global([data-theme='dark']) .again:active {
		box-shadow: 0 0 0 rgb(0 0 0 / 0.5);
	}

	:global([data-theme='dark']) .region {
		border-color: transparent;
		background: rgb(255 255 255 / 0.035);
	}

	.region {
		padding: 0.55rem 0.6rem 0.65rem;
		border: 1px dashed var(--line);
		border-radius: 0.6rem;
	}

	.instance {
		position: relative;
		flex: 1;
		aspect-ratio: 1;
		max-width: 2.1rem;
		border-radius: 0.4rem;
		border: 1px solid var(--line);
		background: transparent;
		transition:
			background-color 0.35s,
			border-color 0.35s,
			scale 0.45s var(--ease-spring),
			rotate 0.45s var(--ease-spring),
			translate 0.08s ease-out,
			box-shadow 0.08s ease-out;
	}

	:global([data-theme='dark']) .instance:not(.healthy):not(.dead) {
		border-color: transparent;
		background: rgb(255 255 255 / 0.05);
	}

	.instance.starting {
		border-color: var(--faint);
		background: var(--wash);
		animation: pulse 0.5s ease-in-out infinite alternate;
	}

	/* Healthy instances are keycaps: raised, and they go down when hit. */
	.instance.healthy {
		border-color: transparent;
		background: color-mix(in srgb, var(--live) 30%, var(--paper));
		box-shadow: 0 3px 0 color-mix(in srgb, var(--live) 70%, #000);
		translate: 0 -2px;
		cursor: crosshair;
	}

	.instance.healthy:active {
		translate: 0 1px;
		box-shadow: 0 0 0 color-mix(in srgb, var(--live) 70%, #000);
	}

	.instance.healthy::after {
		content: '';
		position: absolute;
		inset: 35%;
		border-radius: 50%;
		background: var(--live);
	}

	.instance.healthy:hover {
		scale: 1.12;
		rotate: -6deg;
		background: color-mix(in srgb, var(--accent) 30%, var(--paper));
		box-shadow: 0 3px 0 color-mix(in srgb, var(--accent) 70%, #000);
	}

	.instance.healthy:hover::after {
		background: var(--accent);
	}

	.instance.dead {
		border-color: var(--accent);
		background: color-mix(in srgb, var(--accent) 30%, transparent);
		scale: 0.8;
		rotate: 12deg;
	}

	@keyframes pulse {
		to {
			opacity: 0.45;
		}
	}

	.nudge {
		flex: none;
		font-family: var(--font-hand);
		font-size: 1.1rem;
		font-weight: 600;
		line-height: 1;
		color: var(--accent);
		rotate: -3deg;
		opacity: 0;
		translate: 6px 0;
		transition:
			opacity 0.4s,
			translate 0.5s var(--ease-spring);
	}

	.nudge.show {
		opacity: 1;
		translate: 0 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.instance,
		.bar span,
		.nudge {
			transition: none;
		}

		.instance.starting {
			animation: none;
		}
	}
</style>
