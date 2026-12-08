<script lang="ts">
	import { prefersReducedMotion } from '#lib/motion.ts';

	/**
	 * A postage-stamp chessboard. The knight warms up with L-shaped hops;
	 * the whole thing is an invite to play on chess.com.
	 */

	let { invite }: { invite: string } = $props();

	// A short closed warm-up on the queenside — every step is a legal knight move.
	const PATH: [number, number][] = [
		[1, 0], // b1
		[2, 2], // c3
		[0, 3], // a4
		[1, 5], // b6
		[2, 3], // c4
		[0, 2], // a3
		[1, 0] // home
	];

	const FILES = 'abcdefgh';
	let step = $state(0);
	let hops = $state(0);
	let flying = $state(false);

	const square = $derived(PATH[step]);
	const label = $derived(`${FILES[square[0]]}${square[1] + 1}`);
	const prompt = $derived(hops >= 3 ? 'challenge me' : 'your move');

	function hop() {
		if (flying) return;
		flying = true;
		hops += 1;
		const next = (step + 1) % (PATH.length - 1);
		step = next;
		setTimeout(() => (flying = false), prefersReducedMotion() ? 0 : 280);
	}

	$effect(() => {
		if (prefersReducedMotion()) return;
		const timer = setInterval(() => {
			if (flying) return;
			step = (step + 1) % (PATH.length - 1);
		}, 1400);
		return () => clearInterval(timer);
	});
</script>

<div class="chess">
	<button type="button" class="board" class:flying onclick={hop} aria-label="Hop the knight to {label}">
		{#each Array(64) as _, i (i)}
			{@const file = i % 8}
			{@const rank = 7 - Math.floor(i / 8)}
			{@const dark = (file + rank) % 2 === 1}
			<span class="sq" class:dark class:here={square[0] === file && square[1] === rank}></span>
		{/each}
		<span
			class="knight"
			class:flying
			style="--f: {square[0]}; --r: {square[1]}"
			aria-hidden="true">♞&#xFE0E;</span
		>
	</button>

	<a class="invite link" href={invite} target="_blank" rel="noreferrer me">
		<span class="hand">{prompt}</span>
		<span class="where">on chess.com</span>
		<span class="arrow" aria-hidden="true">↗</span>
	</a>
	<p class="hint" aria-hidden="true">tap the knight · then challenge me</p>
</div>

<style>
	.chess {
		display: grid;
		justify-items: start;
		gap: 0.65rem;
	}

	.board {
		position: relative;
		display: grid;
		grid-template-columns: repeat(8, 1fr);
		width: 9.5rem;
		aspect-ratio: 1;
		padding: 0;
		border: 0;
		border-radius: 0.35rem;
		overflow: hidden;
		background: color-mix(in srgb, var(--ink) 88%, #5c4030);
		box-shadow:
			0 1px 0 color-mix(in srgb, var(--ink) 18%, transparent),
			0 8px 18px rgb(0 0 0 / 0.14);
		cursor: pointer;
		touch-action: manipulation;
	}

	.sq {
		background: #efe6d4;
	}

	.sq.dark {
		background: #6b5843;
	}

	:global([data-theme='dark']) .sq {
		background: #d9cbb3;
	}

	:global([data-theme='dark']) .sq.dark {
		background: #4a3c2e;
	}

	.sq.here {
		box-shadow: inset 0 0 0 1.5px color-mix(in srgb, var(--accent) 70%, transparent);
	}

	.knight {
		position: absolute;
		top: 0;
		left: 0;
		z-index: 1;
		display: grid;
		place-items: center;
		width: 12.5%;
		height: 12.5%;
		translate: calc(var(--f) * 100%) calc((7 - var(--r)) * 100%);
		font-size: 0.95rem;
		line-height: 1;
		color: #17160f;
		filter: drop-shadow(0 1px 0 rgb(255 255 255 / 0.35));
		transition:
			translate 0.28s var(--ease-spring),
			scale 0.28s var(--ease-spring);
		pointer-events: none;
	}

	.knight.flying {
		scale: 1.18;
		rotate: -12deg;
	}

	.invite {
		display: inline-flex;
		align-items: baseline;
		gap: 0.35rem;
		font-size: 0.95rem;
	}

	.hand {
		font-family: var(--font-hand);
		font-size: 1.35rem;
		font-weight: 700;
		line-height: 1;
		color: var(--accent);
		rotate: -2deg;
	}

	.where {
		color: var(--muted);
		font-size: 0.92rem;
	}

	.hint {
		font-family: var(--font-mono);
		font-size: 10px;
		color: var(--faint);
		letter-spacing: 0.02em;
	}

	@media (prefers-reduced-motion: reduce) {
		.knight {
			transition: none;
		}
	}
</style>
