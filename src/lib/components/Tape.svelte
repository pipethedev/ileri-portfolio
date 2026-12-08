<script lang="ts">
	import { prefersReducedMotion } from '#lib/motion.ts';
	import type { NowPlaying } from '#lib/spotify.ts';

	/**
	 * What I'm listening to, as a mixtape. The label is real paper with the
	 * track written on it by hand; the reels turn while something is playing,
	 * and the tape winds from the left reel to the right as the song goes.
	 * Hover to tilt it and fast-forward; click to open the track in Spotify.
	 */

	let signal = $state<NowPlaying | null>(null);
	let fetchedAt = $state(0);
	let now = $state(0);

	async function tune() {
		try {
			const response = await fetch('/api/now-playing');
			if (!response.ok) return;
			signal = (await response.json()) as NowPlaying;
			fetchedAt = Date.now();
			now = fetchedAt;
		} catch {
			// Keep showing the last thing we heard about.
		}
	}

	$effect(() => {
		tune();
		const poll = setInterval(tune, 20_000);
		// Between polls the clock on the tape keeps its own time.
		const tick = setInterval(() => (now = Date.now()), 1000);
		return () => {
			clearInterval(poll);
			clearInterval(tick);
		};
	});

	const live = $derived(Boolean(signal?.playing));
	const track = $derived(signal?.title ? signal : null);

	const elapsed = $derived.by(() => {
		if (!track?.durationMs || track.progressMs === null) return null;
		const drift = live ? now - fetchedAt : 0;
		return Math.min(track.durationMs, track.progressMs + drift);
	});

	/** How far through the song: 0 is all tape on the left reel. */
	const wound = $derived(elapsed !== null && track?.durationMs ? elapsed / track.durationMs : 0.32);

	const clock = (ms: number) => {
		const seconds = Math.floor(ms / 1000);
		return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
	};

	const status = $derived(live ? 'playing now' : track ? 'last played' : 'nothing on right now');

	// The cassette leans towards the pointer.
	let tilt = $state({ x: 0, y: 0 });

	function lean(event: PointerEvent) {
		if (prefersReducedMotion() || event.pointerType === 'touch') return;
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		tilt = {
			x: ((event.clientX - box.left) / box.width - 0.5) * 2,
			y: ((event.clientY - box.top) / box.height - 0.5) * 2
		};
	}
</script>

<div class="deck">
	<div class="lean" role="presentation" onpointermove={lean} onpointerleave={() => (tilt = { x: 0, y: 0 })}>
	<svelte:element
		this={track?.url ? 'a' : 'div'}
		class="tape"
		class:live
		class:blank={!track}
		href={track?.url ?? undefined}
		target={track?.url ? '_blank' : undefined}
		rel={track?.url ? 'noreferrer' : undefined}
		aria-label={track
			? `${status}: ${track.title} by ${track.artist}. Open in Spotify.`
			: 'Nothing playing right now'}
		style="--tx: {tilt.x}; --ty: {tilt.y}; --wound: {wound}"
	>
		<span class="shell" aria-hidden="true">
			<span class="screw tl"></span><span class="screw tr"></span>
			<span class="screw bl"></span><span class="screw br"></span>

			<span class="label">
				<span class="side">A</span>
				<span class="writing">
					<span class="title">{track?.title ?? 'blank tape'}</span>
					<span class="artist">{track?.artist ?? 'press play on something, Ileri'}</span>
				</span>

				<span class="window">
					<span class="reel left">
						<span class="pack"></span>
						<span class="hub"></span>
					</span>
					<span class="strip"></span>
					<span class="reel right">
						<span class="pack"></span>
						<span class="hub"></span>
					</span>
				</span>

				<span class="rule"></span>
				<span class="meta">
					<span>{status}</span>
					<span class="tabular-nums">
						{#if track?.durationMs}
							{elapsed !== null && live ? `${clock(elapsed)} / ` : ''}{clock(track.durationMs)}
						{:else}
							C-60
						{/if}
					</span>
				</span>
			</span>

			<span class="foot">
				<span></span><span></span><span class="wide"></span><span></span><span></span>
			</span>
			<span class="sheen"></span>
		</span>
	</svelte:element>
	</div>

	{#if track?.artwork}
		<div class="sleeve" aria-hidden="true">
			<span class="tape-strip"></span>
			<img src={track.artwork} alt="" width="96" height="96" loading="lazy" />
		</div>
	{/if}

	<p class="note" aria-hidden="true">
		{#if live}
			<span class="bars"><i></i><i></i><i></i><i></i></span>
			this is on right now
		{:else if track}
			the last thing I had on
		{:else}
			quiet in here
		{/if}
	</p>
</div>

<style>
	.deck {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		gap: 1rem 1.5rem;
		perspective: 900px;
	}

	.lean {
		width: min(100%, 21rem);
		perspective: 900px;
	}

	.tape {
		display: block;
		width: 100%;
		container-type: inline-size;
		border-radius: 3.2cqw;
		transform: rotateX(calc(var(--ty) * -7deg)) rotateY(calc(var(--tx) * 9deg)) rotate(-2deg);
		transition: transform 0.35s var(--ease-out-expo);
		-webkit-tap-highlight-color: transparent;
	}

	.tape:hover {
		transition-duration: 0.12s;
	}

	/* The shell: smoked plastic, a little see-through, with a moulded edge. */
	.shell {
		position: relative;
		display: block;
		aspect-ratio: 1.58;
		border-radius: 3.2cqw;
		background:
			linear-gradient(160deg, rgb(255 255 255 / 0.16), transparent 38%),
			linear-gradient(#35302a, #1f1b17);
		box-shadow:
			inset 0 0.4cqw 0 rgb(255 255 255 / 0.16),
			inset 0 -0.6cqw 0 rgb(0 0 0 / 0.45),
			0 0.6cqw 0 #14110e,
			0 calc(4cqw + var(--ty) * 2cqw) 6cqw -2cqw rgb(0 0 0 / 0.45);
		overflow: hidden;
	}

	.screw {
		position: absolute;
		width: 2.6cqw;
		aspect-ratio: 1;
		border-radius: 50%;
		background:
			linear-gradient(45deg, transparent 44%, #15120f 44% 56%, transparent 56%),
			radial-gradient(circle at 35% 30%, #9a948a, #55504a);
	}

	.screw.tl {
		top: 2.2cqw;
		left: 2.2cqw;
	}

	.screw.tr {
		top: 2.2cqw;
		right: 2.2cqw;
		rotate: 60deg;
	}

	.screw.bl {
		bottom: 2.2cqw;
		left: 2.2cqw;
		rotate: 25deg;
	}

	.screw.br {
		bottom: 2.2cqw;
		right: 2.2cqw;
		rotate: 100deg;
	}

	/* The label is the same photographed paper as the opening. */
	.label {
		position: absolute;
		inset: 5.5% 6% auto 6%;
		height: 70%;
		border-radius: 1.6cqw;
		background:
			linear-gradient(to bottom, transparent 0 21%, var(--accent) 21% 23.5%, transparent 23.5%),
			/* a wash over the photo, so the creases stay under the handwriting */
			linear-gradient(rgb(246 241 230 / 0.62), rgb(246 241 230 / 0.62)),
			url('/paper/sheet.jpg') center / 160%,
			#f6f1e6;
		background-blend-mode: normal, normal, multiply, normal;
		box-shadow:
			inset 0 0 0 0.25cqw rgb(0 0 0 / 0.08),
			0 0.3cqw 0.6cqw rgb(0 0 0 / 0.4);
		color: #17160f;
	}

	.side {
		position: absolute;
		top: 4%;
		left: 2.6%;
		display: grid;
		place-items: center;
		width: 6cqw;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #17160f;
		color: #f6f1e6;
		font-family: var(--font-mono);
		font-size: 3.4cqw;
		font-weight: 600;
	}

	.writing {
		position: absolute;
		inset: 2% 3% auto 12%;
		display: grid;
		gap: 0.6cqw;
		rotate: -1.2deg;
	}

	.title {
		font-family: var(--font-hand);
		font-size: 7.6cqw;
		font-weight: 700;
		line-height: 0.95;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.artist {
		margin-top: 2.6cqw;
		font-family: var(--font-hand);
		font-size: 4.8cqw;
		font-weight: 500;
		line-height: 1;
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		color: #4a463c;
	}

	.blank .title,
	.blank .artist {
		color: #8d887c;
	}

	/* The window onto the reels. */
	.window {
		position: absolute;
		left: 21%;
		right: 21%;
		top: 43%;
		height: 37%;
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 0 6%;
		border-radius: 1.4cqw;
		background: linear-gradient(#1b1714, #0e0c0a);
		box-shadow:
			inset 0 0.5cqw 1cqw rgb(0 0 0 / 0.8),
			0 0.2cqw 0 rgb(255 255 255 / 0.5);
		overflow: hidden;
	}

	.reel {
		position: relative;
		display: grid;
		place-items: center;
		width: 9.6cqw;
		aspect-ratio: 1;
	}

	/* The wound tape: fat on the left at the start, fat on the right by the end. */
	.pack {
		position: absolute;
		width: calc(100% * (1.05 + 1.35 * (1 - var(--wound))));
		aspect-ratio: 1;
		border-radius: 50%;
		background: repeating-radial-gradient(circle, #3a2b20 0 0.25cqw, #2a1f17 0.25cqw 0.5cqw);
		transition: width 1s linear;
	}

	.right .pack {
		width: calc(100% * (1.05 + 1.35 * var(--wound)));
	}

	.hub {
		position: relative;
		width: 100%;
		aspect-ratio: 1;
		border-radius: 50%;
		background:
			radial-gradient(circle, #0e0c0a 0 22%, transparent 23%),
			repeating-conic-gradient(#f4efe4 0 30deg, #0e0c0a 30deg 60deg);
		mask: radial-gradient(circle, #000 0 22%, transparent 23% 30%, #000 31% 52%, transparent 53%);
		-webkit-mask: radial-gradient(circle, #000 0 22%, transparent 23% 30%, #000 31% 52%, transparent 53%);
		box-shadow: 0 0 0 0.5cqw #f4efe4;
		animation: spin 2.6s linear infinite paused;
	}

	.live .hub {
		animation-play-state: running;
	}

	/* Hovering is fast-forward. */
	.tape:hover .hub {
		animation-play-state: running;
		animation-duration: 0.5s;
	}

	.strip {
		flex: 1;
		height: 0.5cqw;
		margin: 0 -1cqw;
		align-self: flex-end;
		margin-bottom: 14%;
		background: #3a2b20;
	}

	@keyframes spin {
		to {
			rotate: 360deg;
		}
	}

	.rule {
		position: absolute;
		inset: auto 4% 13% 4%;
		border-top: 0.3cqw solid rgb(23 22 15 / 0.25);
	}

	.meta {
		position: absolute;
		inset: auto 4% 3.5% 4%;
		display: flex;
		justify-content: space-between;
		font-family: var(--font-mono);
		font-size: 2.9cqw;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: #4a463c;
	}

	.live .meta span:first-child {
		color: var(--accent);
	}

	/* The trapezoid under the label where the heads go. */
	.foot {
		position: absolute;
		left: 17%;
		right: 17%;
		bottom: 0;
		height: 19%;
		display: flex;
		align-items: center;
		justify-content: space-evenly;
		background: linear-gradient(#2a2520, #171411);
		clip-path: polygon(6% 0, 94% 0, 100% 100%, 0 100%);
		box-shadow: inset 0 0.3cqw 0 rgb(255 255 255 / 0.08);
	}

	.foot span {
		width: 3.2cqw;
		aspect-ratio: 1;
		border-radius: 50%;
		background: #0b0a08;
		box-shadow: inset 0 0.3cqw 0.4cqw rgb(0 0 0 / 0.9);
	}

	.foot .wide {
		width: 9cqw;
		aspect-ratio: auto;
		height: 2.6cqw;
		border-radius: 0.6cqw;
	}

	/* A highlight that slides across as it tilts. */
	.sheen {
		position: absolute;
		inset: 0;
		pointer-events: none;
		background: linear-gradient(
			115deg,
			transparent 30%,
			rgb(255 255 255 / 0.14) 46%,
			transparent 58%
		);
		translate: calc(var(--tx) * 22%) 0;
		transition: translate 0.35s var(--ease-out-expo);
	}

	/* The record's sleeve, taped up beside the cassette. */
	.sleeve {
		position: relative;
		padding: 5px 5px 16px;
		background: #fff;
		border-radius: 2px;
		rotate: 5deg;
		margin-bottom: 0.6rem;
		box-shadow:
			0 1px 1px rgb(0 0 0 / 0.16),
			0 8px 14px -6px rgb(0 0 0 / 0.35);
		transition:
			rotate 0.45s var(--ease-spring),
			scale 0.45s var(--ease-spring);
	}

	.sleeve:hover {
		rotate: -2deg;
		scale: 1.06;
	}

	.sleeve img {
		display: block;
		width: 96px;
		height: 96px;
		object-fit: cover;
	}

	.tape-strip {
		position: absolute;
		top: -9px;
		left: 50%;
		width: 44px;
		height: 16px;
		background: rgb(233 214 160 / 0.8);
		translate: -50% 0;
		rotate: -4deg;
	}

	.note {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 1.2rem;
		font-family: var(--font-hand);
		font-size: 1.25rem;
		font-weight: 600;
		line-height: 1;
		color: var(--muted);
		rotate: -3deg;
	}

	.bars {
		display: inline-flex;
		align-items: flex-end;
		gap: 2px;
		height: 14px;
	}

	.bars i {
		width: 3px;
		height: 100%;
		border-radius: 1px;
		background: var(--accent);
		transform-origin: 50% 100%;
		animation: bounce 0.9s ease-in-out infinite alternate;
	}

	.bars i:nth-child(2) {
		animation-delay: -0.35s;
	}

	.bars i:nth-child(3) {
		animation-delay: -0.6s;
	}

	.bars i:nth-child(4) {
		animation-delay: -0.15s;
	}

	@keyframes bounce {
		from {
			scale: 1 0.25;
		}
		to {
			scale: 1 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tape,
		.sheen,
		.sleeve {
			transition: none;
		}

		.hub,
		.bars i {
			animation: none;
		}
	}
</style>
