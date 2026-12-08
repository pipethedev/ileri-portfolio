<script lang="ts">
	import { prefersReducedMotion } from '#lib/motion.ts';

	/**
	 * Cut-paper Chelsea players, each looping a move.
	 *
	 * Every figure is the same jointed rig (shoulders, elbows, hips, knees)
	 * posed by a function of time. The clock only ticks twelve times a second,
	 * which gives the held-frame rhythm of stop-motion.
	 */

	import type { Move, Player } from '#lib/content-types.ts';

	let { players }: { players: Player[] } = $props();

	const BLUE = '#0a3ea6';
	const NAVY = '#082f80';
	const WHITE = '#f6f1e6';
	const BOOT = '#17160f';

	interface Pose {
		/** Whole-body lift and lean. */
		y: number;
		lean: number;
		head: number;
		/** Shoulder and elbow, viewer's left then right. */
		la: number;
		lf: number;
		ra: number;
		rf: number;
		/** Hip and knee, viewer's left then right. */
		lt: number;
		ls: number;
		rt: number;
		rs: number;
		ball?: { x: number; y: number; spin: number };
	}

	const rest: Pose = { y: 0, lean: 0, head: 0, la: 6, lf: 4, ra: -6, rf: -4, lt: 2, ls: 0, rt: -2, rs: 0 };

	function pose(move: Move, time: number, tick: number): Pose {
		if (move === 'cold') {
			// Arms locked across the chest, rubbing, with a shiver on every frame.
			const j = tick % 2 ? 1 : -1;
			const sway = Math.sin(time * 1.6);
			return {
				...rest,
				lean: sway * 2 + j * 0.7,
				head: 5 + sway * 3,
				la: 10 + j,
				lf: -116 + j * 6,
				ra: -10 + j,
				rf: 116 + j * 6,
				lt: 3,
				rt: -3
			};
		}

		if (move === 'juggle') {
			// Knee to knee: the ball arcs across the body between touches.
			const period = 1.36;
			const p = (time % period) / period;
			const right = p < 0.5;
			const h = (p % 0.5) / 0.5;
			const lift = Math.sin(Math.PI * h) ** 2;
			// Contacts happen at p = 0.25 (right knee) and p = 0.75 (left knee).
			const u = ((p + 0.25) % 0.5) / 0.5;
			const fromRight = p >= 0.25 && p < 0.75;
			const x = fromRight ? 109 - 98 * u : 11 + 98 * u;
			return {
				...rest,
				y: -3 * lift,
				lean: (right ? 3 : -3) * lift,
				head: (right ? -5 : 5) * lift,
				la: 40 + (right ? 10 : -4) * lift,
				lf: 14,
				ra: -40 + (right ? 4 : -10) * lift,
				rf: -14,
				lt: right ? 3 : 68 * lift,
				ls: right ? 0 : -76 * lift,
				rt: right ? -68 * lift : -3,
				rs: right ? 76 * lift : 0,
				ball: { x, y: 114 - 4 * 60 * u * (1 - u), spin: time * 300 }
			};
		}

		// Both fists up, bouncing.
		const p = (time % 0.84) / 0.84;
		const up = 0.5 - 0.5 * Math.cos(2 * Math.PI * p);
		return {
			...rest,
			y: -13 * up,
			head: -7,
			la: 154 - 8 * up,
			lf: 62 - 56 * up,
			ra: -154 + 8 * up,
			rf: -62 + 56 * up,
			lt: 2 + 7 * up,
			ls: -14 * up,
			rt: -2 - 7 * up,
			rs: 14 * up
		};
	}

	let squad: HTMLElement;
	let tick = $state(0);

	$effect(() => {
		if (prefersReducedMotion()) return;
		let timer: ReturnType<typeof setInterval> | undefined;

		// Only animate while the figures are on screen.
		const observer = new IntersectionObserver(([entry]) => {
			clearInterval(timer);
			if (entry.isIntersecting) timer = setInterval(() => (tick += 1), 1000 / 12);
		});
		observer.observe(squad);

		return () => {
			observer.disconnect();
			clearInterval(timer);
		};
	});

	const poses = $derived(players.map((player, i) => pose(player.move, tick / 12 + i * 0.37, tick)));
</script>

<div bind:this={squad} class="squad">
	{#each players as player, i (player._key)}
		{@const p = poses[i]}
		<figure>
			<svg viewBox="-16 -8 152 232" width="104" height="159" role="img" aria-label={player.label}>
				<ellipse class="shadow" cx="60" cy="214" rx={30 + p.y} ry="4" />

				<g transform="translate(0 {p.y}) rotate({p.lean} 60 210)">
					<!-- legs: viewer's left, then right -->
					{#each [{ x: 51, hip: p.lt, knee: p.ls }, { x: 69, hip: p.rt, knee: p.rs }] as leg (leg.x)}
						<g filter="url(#cut)" transform="rotate({leg.hip} {leg.x} 114)">
							<rect x={leg.x - 6.5} y="112" width="13" height="48" rx="6.5" fill={player.skin} />
							<rect x={leg.x - 7.5} y="106" width="15" height="24" rx="5" fill={NAVY} />
							<g transform="rotate({leg.knee} {leg.x} 158)">
								<rect x={leg.x - 5.5} y="154" width="11" height="52" rx="5.5" fill={WHITE} />
								<path
									d="M{leg.x - 6} 205h12l{leg.x < 60 ? -7 : 7} 5h-{leg.x < 60 ? 5 : 19}z"
									fill={BOOT}
									stroke={BOOT}
									stroke-width="3"
									stroke-linejoin="round"
								/>
							</g>
						</g>
					{/each}

					<!-- shirt and shorts -->
					<g filter="url(#cut)">
						<path d="M43 94h34l2 26H41z" fill={NAVY} stroke={NAVY} stroke-width="4" stroke-linejoin="round" />
						<path
							d="M41 40h38l4 7-6 50H43l-6-50z"
							fill={BLUE}
							stroke={BLUE}
							stroke-width="5"
							stroke-linejoin="round"
						/>
						<path d="M53 38c2 5 12 5 14 0" stroke={WHITE} stroke-width="2.4" stroke-linecap="round" fill="none" />
						{#if player.move !== 'cold'}
							<text x="60" y="76" text-anchor="middle" class="number">{player.number}</text>
						{/if}
					</g>

					<!-- head -->
					<g filter="url(#cut)" transform="rotate({p.head} 60 36)">
						<rect x="56" y="27" width="8" height="12" rx="3" fill={player.skin} />
						<ellipse cx="60" cy="19" rx="9.5" ry="11.5" fill={player.skin} />
						<path
							d="M50.300 19c-1.500-9 3.500-14.500 9.700-14.500s11.200 5.500 9.700 14.500c-1.500-4.500-4.500-7-9.700-7s-8.200 2.500-9.700 7z"
							fill={player.hair}
						/>
						{#if player.move === 'juggle'}
							<path
								d="M51.500 22c1 6 4 9.300 8.500 9.300s7.500-3.300 8.500-9.300c-1 3.500-4 5-8.500 5s-7.500-1.500-8.500-5z"
								fill={player.hair}
							/>
						{/if}
					</g>

					<!-- arms go on top so they can cross the chest -->
					{#each [{ x: 40, shoulder: p.la, elbow: p.lf }, { x: 80, shoulder: p.ra, elbow: p.rf }] as arm (arm.x)}
						<g filter="url(#cut)" transform="rotate({arm.shoulder} {arm.x} 46)">
							<rect x={arm.x - 5} y="44" width="10" height="38" rx="5" fill={player.skin} />
							<rect x={arm.x - 6.5} y="41" width="13" height="23" rx="6" fill={BLUE} />
							<g transform="rotate({arm.elbow} {arm.x} 80)">
								<rect x={arm.x - 4.500} y="76" width="9" height="34" rx="4.500" fill={player.skin} />
								<circle cx={arm.x} cy="111" r="5.200" fill={player.skin} />
							</g>
						</g>
					{/each}
				</g>

				{#if p.ball}
					<g filter="url(#cut)" transform="translate({p.ball.x} {p.ball.y}) rotate({p.ball.spin})">
						<circle r="7.500" fill={WHITE} />
						<path d="m0-3.400 3.200 2.300-1.200 3.800h-4l-1.200-3.800z" fill={BOOT} />
						<path d="M0-3.400v-4M3.200-1.100 7-2.400M2 2.700l2.400 3.300M-2 2.700l-2.400 3.300M-3.200-1.100-7-2.400" stroke={BOOT} stroke-width="1" />
					</g>
				{/if}

				{#if player.move === 'cold' && tick % 2}
					<g stroke="var(--muted)" stroke-width="1.800" stroke-linecap="round" fill="none">
						<path d="M22 52c-3 3 3 5 0 8s3 5 0 8" />
						<path d="M98 52c3 3-3 5 0 8s-3 5 0 8" />
					</g>
				{/if}
			</svg>
			<figcaption>
				<span class="name">{player.name}</span>
				<span class="shirt">{player.number}</span>
			</figcaption>
		</figure>
	{/each}
</div>

<style>
	.squad {
		display: flex;
		align-items: flex-end;
		gap: 0.25rem;
		margin-left: -0.75rem;
	}

	figure {
		display: grid;
		justify-items: center;
	}

	svg {
		display: block;
		overflow: visible;
	}

	.shadow {
		fill: var(--ink);
		opacity: 0.13;
	}

	.number {
		font-family: var(--font-sans);
		font-size: 19px;
		font-weight: 700;
		letter-spacing: -0.03em;
		fill: #f6f1e6;
	}

	figcaption {
		display: flex;
		align-items: baseline;
		gap: 0.4rem;
		margin-top: 0.15rem;
	}

	.name {
		font-family: var(--font-hand);
		font-size: 1.2rem;
		font-weight: 600;
		line-height: 1;
		color: var(--ink);
	}

	.shirt {
		font-family: var(--font-mono);
		font-size: 10px;
		color: var(--faint);
	}
</style>
