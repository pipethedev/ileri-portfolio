<script lang="ts">
	import { untrack } from 'svelte';
	import { scroll } from '#lib/scroll.svelte.ts';
	import type { Opening } from '#lib/content-types.ts';

	/**
	 * The opening: a ball of crumpled white paper that the scroll un-crumples.
	 * The ball and the sheet's wrinkles are photographs of real paper (see
	 * static/paper/CREDITS.md), not drawn.
	 * Flat, it is a print of Drogba's knee slide; keep scrolling and it is
	 * screwed back up and tossed away, leaving the page.
	 *
	 * Everything is a function of scroll position, so it runs forwards and
	 * backwards and never plays on its own.
	 *
	 * The clip, captions, audio and paper images are edited in Sanity.
	 */

	let { name, role, content }: { name: string; role: string; content: Opening } = $props();

	const CLIP_RATIO = 1.8;

	const clamp = (value: number) => Math.min(1, Math.max(0, value));
	const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
	/** 0 below `from`, 1 above `to`, eased in between. */
	const ramp = (value: number, from: number, to: number) => {
		const t = clamp((value - from) / (to - from));
		return t * t * (3 - 2 * t);
	};

	// The sheet's outline as 24 points: a lumpy ball when crumpled, a rectangle
	// when flat. Matching point counts let the two blend.
	const POINTS = 24;
	const SHEET_RATIO = 1.32;
	const lumps = [0.93, 0.78, 0.98, 0.84, 0.72, 0.95, 0.88, 0.76, 1, 0.82, 0.9, 0.74, 0.96, 0.8, 0.7, 0.92, 0.86, 0.99, 0.75, 0.89, 0.81, 0.97, 0.73, 0.87];

	const outline = Array.from({ length: POINTS }, (_, i) => {
		// Walk the rectangle's edge clockwise from the top-left corner.
		const side = Math.floor((i / POINTS) * 4);
		const along = ((i / POINTS) * 4) % 1;
		const flat = [
			[along * 100, 0],
			[100, along * 100],
			[100 - along * 100, 100],
			[0, 100 - along * 100]
		][side];
		const angle = Math.atan2(flat[1] - 50, (flat[0] - 50) * SHEET_RATIO);
		const radius = 36 * lumps[i];
		const ball = [50 + (Math.cos(angle) * radius) / SHEET_RATIO, 50 + Math.sin(angle) * radius];
		return { flat, ball };
	});

	let section: HTMLElement;
	let range = $state(1);

	$effect(() => {
		const measure = () => (range = Math.max(1, section.offsetHeight - innerHeight));
		measure();
		addEventListener('resize', measure);
		return () => removeEventListener('resize', measure);
	});

	const progress = $derived(clamp(scroll.y / range));
	const opening = $derived(ramp(progress, 0.02, 0.34));
	const closing = $derived(ramp(progress, 0.6, 0.96));
	/** 0 is a ball, 1 is a flat sheet. */
	const flat = $derived(opening * (1 - closing));

	const clip = $derived(
		`polygon(${outline
			.map(({ flat: f, ball: b }) => `${lerp(b[0], f[0], flat).toFixed(2)}% ${lerp(b[1], f[1], flat).toFixed(2)}%`)
			.join(',')})`
	);

	// It tumbles open one way and is tossed away the other.
	const turn = $derived((1 - opening) * -32 + closing * 26);
	const size = $derived(lerp(0.62, 1, flat) * lerp(1, 0.5, ramp(progress, 0.9, 1)));
	const lift = $derived(ramp(progress, 0.82, 1) * -46);
	const gone = $derived(ramp(progress, 0.93, 1));
	const print = $derived(ramp(flat, 0.72, 0.97));
	// The photographed ball gives way to the sheet as it starts to open.
	const ball = $derived(1 - ramp(flat, 0.06, 0.36));
	const sheet = $derived(ramp(flat, 0.03, 0.26));

	// The commentary loops while the sheet is flat. Browsers block sound until a
	// real gesture (scroll does not count), and that permission is fleeting — so
	// the first pointer/key anywhere primes this element during the gesture;
	// opening the sheet later can then start playback without another click.
	const isOpen = $derived(print > 0.6);
	let audio: HTMLAudioElement | undefined;
	let primed = false;
	let waiting = false;

	function shout(restart = false) {
		if (!audio) return;
		if (!audio.paused && !restart) return;
		if (restart) audio.currentTime = 0;
		audio.play().then(
			() => (waiting = false),
			() => (waiting = true)
		);
	}

	$effect(() => {
		const el = new Audio(content.audio);
		el.preload = 'auto';
		el.loop = true;
		audio = el;

		const prime = () => {
			if (!audio) return;

			// Already unlocked: if the sheet is open (or was waiting), play now.
			if (primed) {
				if (waiting || untrack(() => isOpen)) shout();
				return;
			}

			primed = true;
			const a = audio;
			const resume = untrack(() => isOpen);

			// Spend the user gesture on a muted play/pause so later unmuted
			// playback (when the paper opens) is allowed without another click.
			a.muted = true;
			a.play().then(
				() => {
					a.pause();
					a.currentTime = 0;
					a.muted = false;
					if (resume || untrack(() => isOpen)) shout(true);
				},
				() => {
					a.muted = false;
					waiting = true;
					if (resume || untrack(() => isOpen)) shout(true);
				}
			);
		};

		const events = ['pointerdown', 'keydown', 'touchend'] as const;
		const opts: AddEventListenerOptions = { capture: true, passive: true };
		for (const type of events) window.addEventListener(type, prime, opts);

		return () => {
			el.pause();
			if (audio === el) audio = undefined;
			for (const type of events) window.removeEventListener(type, prime, opts);
		};
	});

	$effect(() => {
		if (isOpen) untrack(() => shout(true));
		else audio?.pause();
	});

	// Tapping the ball opens it. Unlike scrolling, a tap is a gesture browsers
	// accept, so the commentary can start the moment the sheet comes flat.
	function openUp() {
		scrollTo({ top: range * 0.47, behavior: 'smooth' });
	}

	// Once the paper is on its way out, the page below may make its entrance.
	$effect(() => {
		window.__unfold = true;
	});

	$effect(() => {
		if (progress < 0.64 && scroll.y < range) return;
		const root = document.documentElement;
		if (!root.classList.contains('intro-on')) return;
		root.classList.remove('intro-on');
		dispatchEvent(new Event('intro:done'));
	});
</script>

<section bind:this={section} class="unfold" aria-label="Opening">
	<div class="stage" style="opacity: {1 - gone}">
		<p class="who" style="opacity: {1 - closing}">
			{name} <span>·</span> {role}
		</p>

		<div
			class="paper"
			style="transform: translateY({lift}vh) rotate({turn}deg) scale({size}); --flat: {flat}"
		>
			<div class="sheet" style="clip-path: {clip}; opacity: {sheet}">
				<div class="page" style="opacity: {print}">
					<div class="photo" style="aspect-ratio: {CLIP_RATIO}">
						<iframe
							src={content.clip}
							title={content.clipTitle}
							tabindex="-1"
							loading="eager"
							allow="autoplay"
						></iframe>
					</div>
					<p class="caption">
						<span class="shout">{content.shout}</span>
						<span class="eleven">{content.caption}</span>
					</p>
				</div>

				<!-- real wrinkles, multiplied over everything printed on the sheet -->
				<span class="wrinkles" style:background-image={`url("${content.paperSheet}")`} aria-hidden="true"></span>
			</div>

			<img
				class="ball"
				src={content.paperBall}
				alt=""
				width="468"
				height="468"
				style="opacity: {ball}; scale: {1 + flat * 1.1}"
			/>
		</div>

		{#if progress < 0.12}
			<button type="button" class="tap" aria-label="Open the paper" onclick={openUp}></button>
		{/if}

		<p class="hint" style="opacity: {1 - ramp(progress, 0.01, 0.08)}" aria-hidden="true">
			{content.hint}
			<span class="or">or tap the paper</span>
			<svg viewBox="0 0 24 40" fill="none">
				<path d="M12 2c-5 10 6 16 0 34m0 0-7-8m7 8 7-7" />
			</svg>
		</p>
	</div>
</section>

<style>
	.unfold {
		position: relative;
		height: 190svh;
		/* The page rises into view while the paper is being screwed up. */
		margin-bottom: -45svh;
	}

	.stage {
		position: sticky;
		top: 0;
		display: grid;
		place-items: center;
		height: 100svh;
		overflow: hidden;
	}

	.who {
		position: absolute;
		top: 2rem;
		left: 50%;
		translate: -50% 0;
		font-family: var(--font-mono);
		font-size: 11px;
		letter-spacing: 0.04em;
		white-space: nowrap;
		color: color-mix(in srgb, var(--ink) 72%, var(--muted));
		/* Soft extruded type — stacked offsets catch light and cast depth. */
		text-shadow:
			0.5px 0.5px 0 color-mix(in srgb, var(--ink) 22%, transparent),
			1px 1px 0 color-mix(in srgb, var(--ink) 16%, transparent),
			1.5px 1.5px 0 color-mix(in srgb, var(--ink) 11%, transparent),
			2px 2px 0 color-mix(in srgb, var(--ink) 7%, transparent),
			2.5px 3px 6px rgb(0 0 0 / 0.28);
	}

	.who span {
		color: color-mix(in srgb, var(--faint) 80%, var(--ink));
	}

	.paper {
		width: min(86vw, 500px);
		aspect-ratio: 1.32;
		/* The shadow sits on the unclipped wrapper so it follows the outline. */
		filter: drop-shadow(0 2px 2px rgb(0 0 0 / 0.12))
			drop-shadow(0 calc(30px - var(--flat) * 14px) calc(34px - var(--flat) * 10px) rgb(0 0 0 / 0.24));
		will-change: transform;
	}

	.sheet {
		position: relative;
		width: 100%;
		height: 100%;
		background: #fdfdfb;
	}

	/* The photographed ball sits where the sheet will grow from. */
	.ball {
		position: absolute;
		top: 50%;
		left: 50%;
		width: 58%;
		height: auto;
		translate: -50% -50%;
		pointer-events: none;
	}

	.page {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		justify-content: center;
		padding: 0 6.5%;
	}

	.photo {
		position: relative;
		overflow: hidden;
		background: #101010;
	}

	iframe {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		border: 0;
		pointer-events: none;
	}

	.caption {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
		margin-top: 3%;
		font-family: var(--font-hand);
		line-height: 1;
	}

	.shout {
		font-size: clamp(1.5rem, 7vw, 2.4rem);
		font-weight: 700;
		color: #0a3ea6;
		rotate: -3deg;
	}

	.eleven {
		font-size: clamp(1rem, 4.4vw, 1.4rem);
		font-weight: 600;
		color: #17160f;
	}

	/* Deeper creases while it is still half screwed up, fading to the light
	   wrinkling a flattened sheet keeps. */
	.wrinkles {
		position: absolute;
		inset: 0;
		pointer-events: none;
		mix-blend-mode: multiply;
		background-position: center;
		background-size: cover;
		opacity: calc(1 - var(--flat) * 0.5);
		scale: calc(1.5 - var(--flat) * 0.5);
	}

	.hint {
		position: absolute;
		bottom: 9svh;
		display: grid;
		justify-items: center;
		gap: 0.3rem;
		font-family: var(--font-hand);
		font-size: 1.35rem;
		font-weight: 600;
		color: var(--muted);
		rotate: -3deg;
	}

	.hint .or {
		font-size: 1.05rem;
		font-weight: 500;
		color: var(--faint);
	}

	/* An invisible button over the ball: the whole thing is the target. */
	.tap {
		position: absolute;
		top: 50%;
		left: 50%;
		width: min(60vw, 20rem);
		aspect-ratio: 1;
		border-radius: 50%;
		translate: -50% -50%;
		cursor: pointer;
	}

	.hint svg {
		width: 18px;
		stroke: currentColor;
		stroke-width: 1.600;
		stroke-linecap: round;
		stroke-linejoin: round;
		animation: nudge 1.4s var(--ease-out-expo) infinite alternate;
	}

	@keyframes nudge {
		to {
			translate: 0 6px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hint svg {
			animation: none;
		}
	}
</style>
