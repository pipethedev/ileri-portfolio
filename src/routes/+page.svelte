<script lang="ts">
	import { decode } from '#lib/actions/decode.ts';
	import { reveal } from '#lib/actions/reveal.ts';
	import Chess from '#lib/components/Chess.svelte';
	import Clock from '#lib/components/Clock.svelte';
	import CopyEmail from '#lib/components/CopyEmail.svelte';
	import Unfold from '#lib/components/Unfold.svelte';
	import PaperDefs from '#lib/components/PaperDefs.svelte';
	import Pipe from '#lib/components/Pipe.svelte';
	import Tape from '#lib/components/Tape.svelte';
	import Squad from '#lib/components/Squad.svelte';
	import Sticker from '#lib/components/Sticker.svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import Tool from '#lib/components/Tool.svelte';
	import WorkList from '#lib/components/WorkList.svelte';
	import { scroll, trackScroll } from '#lib/scroll.svelte.ts';
	import type { PageProps } from './$types';

	const CHESS_INVITE = 'https://link.chess.com/friend/LLJ7TW';

	let { data }: PageProps = $props();

	const profile = $derived(data.content.profile);
	const roles = $derived(data.content.roles);
	const copy = $derived(data.content.copy);
	const featured = $derived(roles.filter((role) => role.featured));

	// "*a phrase*" in the headline is set in the handwritten face and underlined.
	const words = $derived(
		profile.headline
			.split(/(\*[^*]+\*)/)
			.filter(Boolean)
			.flatMap((part) =>
				part.startsWith('*')
					? [{ text: part.slice(1, -1), accent: true }]
					: part
							.trim()
							.split(/\s+/)
							.map((text) => ({ text, accent: false }))
			)
	);

	const postDate = new Intl.DateTimeFormat('en-GB', {
		month: 'short',
		year: 'numeric',
		timeZone: 'UTC'
	});

	$effect(() => trackScroll());

	// One ticking clock for the page; null until mounted so SSR markup matches.
	let now = $state<Date | null>(null);

	$effect(() => {
		now = new Date();
		const timer = setInterval(() => (now = new Date()), 1000);
		return () => clearInterval(timer);
	});

	const shortTime = $derived(
		now
			? new Intl.DateTimeFormat('en-GB', {
					timeZone: profile.timeZone,
					hour: '2-digit',
					minute: '2-digit',
					hour12: false
				}).format(now)
			: null
	);

	// How the visitor's clock compares with mine.
	const offset = $derived.by(() => {
		if (!now) return null;
		const hours = profile.utcOffset + now.getTimezoneOffset() / 60;
		if (hours === 0) return 'the same as yours';
		const size = `${Math.abs(hours)}h`;
		return hours > 0 ? `${size} ahead of you` : `${size} behind you`;
	});

	const year = new Date().getFullYear();
</script>

<svelte:head>
	<title>{data.seo.title}</title>
	<meta name="description" content={data.seo.description} />
	<meta name="author" content={data.seo.author} />
	<meta name="creator" content={data.seo.author} />
	<meta name="keywords" content={data.seo.keywords.join(', ')} />
	<meta name="robots" content={data.seo.robots} />
	<meta name="googlebot" content={data.seo.robots} />
	<meta name="bingbot" content={data.seo.robots} />
	<link rel="canonical" href={data.seo.canonical} />
	<link rel="alternate" hreflang="en" href={data.seo.canonical} />
	<link rel="alternate" hreflang="x-default" href={data.seo.canonical} />

	<meta property="og:site_name" content={data.seo.author} />
	<meta property="og:locale" content={data.seo.locale} />
	<meta property="og:type" content={data.seo.type} />
	<meta property="og:title" content={data.seo.title} />
	<meta property="og:description" content={data.seo.description} />
	<meta property="og:url" content={data.seo.canonical} />
	<meta property="og:image" content={data.seo.image} />
	<meta property="og:image:secure_url" content={data.seo.image} />
	<meta property="og:image:type" content="image/jpeg" />
	<meta property="og:image:width" content="1280" />
	<meta property="og:image:height" content="720" />
	<meta property="og:image:alt" content={data.seo.imageAlt} />
	<meta property="profile:first_name" content={profile.name} />
	<meta property="profile:username" content={profile.name} />

	<meta name="twitter:card" content={data.seo.twitterCard} />
	<meta name="twitter:title" content={data.seo.title} />
	<meta name="twitter:description" content={data.seo.description} />
	<meta name="twitter:image" content={data.seo.image} />
	<meta name="twitter:image:alt" content={data.seo.imageAlt} />
	<meta name="twitter:site" content="@pipe_dev" />
	<meta name="twitter:creator" content="@pipe_dev" />

	<meta name="application-name" content={data.seo.author} />
	<meta name="apple-mobile-web-app-title" content={data.seo.author} />
	<meta name="format-detection" content="telephone=no" />
	<meta name="geo.region" content="NG" />
	<meta name="geo.placename" content={profile.location} />
	<link rel="author" href="/humans.txt" />
	<link rel="me" href={`mailto:${data.seo.email}`} />
	{#each data.seo.sameAs as href (href)}
		<link rel="me" {href} />
	{/each}

	{@html `<script type="application/ld+json">${JSON.stringify(data.seo.jsonLd).replaceAll('<', '\\u003c')}</script>`}
</svelte:head>

{#snippet label(text: string, node: string)}
	<h2
		use:decode
		data-pipe-node={node}
		class="font-mono text-[11px] tracking-[0.02em] text-muted lowercase"
	>
		{text}
	</h2>
{/snippet}

<PaperDefs />
<Unfold name={profile.name} role={profile.role} content={data.content.opening} />

<!-- Content dissolves as it passes under the top edge. -->
<div class="edge" aria-hidden="true"></div>
<!-- Where there is no room for the rail, a hairline shows how far down you are. -->
<div class="progress lg:hidden" aria-hidden="true" style="scale: {scroll.progress} 1"></div>

<div class="relative mx-auto w-full max-w-[640px] px-6 pt-8 pb-16 sm:pt-16">
	<Pipe />

	<header use:reveal class="reveal flex items-center justify-between">
		<div data-pipe-node="hello" class="name group flex items-center gap-2.5">
			{#if profile.photo}
				<img
					class="face"
					src={profile.photo}
					alt="{profile.name}"
					width="30"
					height="30"
				/>
			{/if}
			<h1 class="flex items-center gap-1 font-medium tracking-[-0.01em]">
				{profile.name}
				<svg class="bolt" width="11" height="14" viewBox="0 0 11 14" aria-hidden="true">
					<path d="M6.6 0 0 8h4.2l-.9 6L10.9 5.6H6.2z" fill="currentColor" />
				</svg>
			</h1>
			<p class="text-muted">{profile.role}, {profile.location}</p>
		</div>

		<div class="flex items-center gap-2">
			<span class="hidden min-[420px]:inline-flex">
				<Clock {now} timeZone={profile.timeZone} label={profile.timeZoneLabel} />
			</span>
			<ThemeToggle />
		</div>
	</header>

	<main>
		<section class="relative mt-16 sm:mt-24">
			<Sticker art="bolt" rotate={12} class="-top-[3.7rem] right-0 sm:-top-16 lg:top-1 lg:-right-24" />
			{#if profile.photo}
				<Sticker
					art="photo"
					src={profile.photo}
					rotate={7}
					delay={90}
					depth={0.08}
					class="hidden lg:block lg:top-24 lg:-right-40"
				/>
			{/if}
			<Sticker art="lagos" text={copy.locationSticker} rotate={-9} delay={140} depth={-0.1} class="hidden lg:block lg:top-64 lg:-right-24" />

			<p class="headline text-balance">
				{#each words as word, i (i)}
					{#if word.accent}
						<span class="word hand" style="--i: {i}"
							>{word.text}<svg viewBox="0 0 120 12" preserveAspectRatio="none" aria-hidden="true">
								<path d="M2 7.500C22 2.500 40 10 60 6s38-4.500 58 .5" />
							</svg></span
						>
					{:else}
						<span class="word" style="--i: {i}">{word.text}</span>
					{/if}{' '}
				{/each}
			</p>

			<div use:reveal={words.length * 42 + 250} class="reveal mt-7 space-y-4 text-muted">
				{#each profile.intro as paragraph (paragraph)}
					<p class="max-w-[58ch] text-pretty">{paragraph}</p>
				{/each}

				{#if featured.length}
					<p class="max-w-[58ch] text-pretty">
						{profile.featuredIntro}
						{#each featured as role, i (role._key)}
							{#if i > 0}{i === featured.length - 1 ? ' and ' : ', '}{/if}
							{#if role.url}
								<a class="link" href={role.url} target="_blank" rel="noreferrer">{role.company}</a>
							{:else}
								<span class="text-ink">{role.company}</span>
							{/if}{/each}.
					</p>
				{/if}
			</div>
		</section>

		<section class="relative mt-20" aria-labelledby="work">
			<div use:reveal class="reveal relative mb-5" id="work">
				{@render label(copy.work, 'work')}
				<Sticker art="ok" rotate={5} delay={260} class="-top-4 right-0" />
			</div>
			<WorkList {roles} />
			<p class="note hidden lg:block" aria-hidden="true">
				<svg width="34" height="30" viewBox="0 0 34 30" fill="none">
					<path d="M31 27C22 27 9 22 5 5m0 0L2 12m3-7 6 4" />
				</svg>
				<span class="whitespace-pre-line">{copy.workNote}</span>
			</p>
		</section>

		{#if data.content.posts.length}
			<section class="mt-20">
				<div use:reveal class="reveal mb-5 flex items-baseline justify-between">
					{@render label(copy.writing, 'writing')}
					{#if data.content.postsUrl}
						<a
							class="link font-mono text-[11px] text-muted"
							href={data.content.postsUrl}
							target="_blank"
							rel="noreferrer"
						>
							{copy.allPosts}<span class="arrow" aria-hidden="true">↗</span>
						</a>
					{/if}
				</div>

				<ul use:reveal class="stagger posts -mx-3">
					{#each data.content.posts as post, i (post._key)}
						<li class="stagger-item" style="--i: {i}">
							<a class="post" href={post.href} target="_blank" rel="noreferrer">
								<span class="flex items-baseline justify-between gap-4">
									<span class="title font-medium text-ink">{post.title}</span>
									<time class="flex-none font-mono text-[11px] text-faint" datetime={post.date}>
										{postDate.format(new Date(post.date))}
									</time>
								</span>
								<span class="mt-0.5 flex items-end justify-between gap-4">
									<span class="max-w-[50ch] text-pretty text-muted">{post.summary}</span>
									<span class="read" aria-hidden="true">{copy.readPost}</span>
								</span>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}

		<section class="mt-20">
			<div use:reveal class="reveal relative mb-5">
				{@render label(copy.stack, 'stack')}
				<Sticker art="go" rotate={-8} delay={140} depth={0.1} class="-top-9 right-14" />
				<Sticker art="ts" rotate={9} delay={240} depth={-0.06} class="-top-5 right-0" />
			</div>
			<dl use:reveal class="stagger stack-list">
				{#each data.content.stack as group, i (group._key)}
					<div
						class="stack-row stagger-item grid grid-cols-1 gap-x-4 gap-y-2 py-3.5 sm:grid-cols-[9.25rem_1fr]"
						style="--i: {i}"
					>
						<dt class="pt-1 text-muted">{group.label}</dt>
						<dd class="flex flex-wrap gap-1.5">
							{#each group.items as tool (tool._key)}
								<Tool {tool} />
							{/each}
						</dd>
					</div>
				{/each}
			</dl>
		</section>

		<section class="mt-20">
			<div use:reveal class="reveal relative mb-5">
				{@render label(copy.offClock, 'off the clock')}
				<Sticker art="knight" rotate={-8} delay={120} depth={0.11} class="-top-5 right-12" />
				<Sticker art="ball" rotate={10} delay={220} depth={-0.05} class="-top-3 right-0" />
			</div>
			<p use:reveal={80} class="reveal max-w-[58ch] text-pretty text-muted">
				<a class="chess-lead link" href={CHESS_INVITE} target="_blank" rel="noreferrer me"
					>{profile.offClockLead}</a
				>, {profile.offClock}
				{#if profile.offClockNote}
					<span class="aside">({profile.offClockNote})</span>
				{/if}
			</p>

			<div use:reveal={120} class="reveal mt-8 flex flex-wrap items-end gap-x-10 gap-y-8">
				<Chess invite={CHESS_INVITE} />
				<div class="relative flex items-end gap-5">
					<Squad players={data.content.squad} />
					<p class="chels hidden sm:block" aria-hidden="true"><span class="whitespace-pre-line">{copy.squadNote}</span></p>
				</div>
			</div>
		</section>

		<section class="mt-20">
			<div use:reveal class="reveal relative mb-5">
				{@render label('On the tape deck', 'tape deck')}
			</div>
			<div use:reveal={80} class="reveal">
				<Tape />
			</div>
		</section>

		<section class="mt-20">
			<div use:reveal class="reveal relative mb-5">
				{@render label(copy.contact, 'contact')}
				<Sticker art="spoilers" text={copy.spoilersSticker} rotate={-5} delay={160} class="-top-5 right-0" />
			</div>
			<div use:reveal={80} class="reveal">
				<CopyEmail email={profile.email} />

				<p class="mt-5 min-h-[1.62em] text-muted">
					{#if shortTime && offset}
						It’s <span class="text-ink tabular-nums">{shortTime}</span> where I am, {offset}.
					{/if}
				</p>

				<ul class="mt-6 flex flex-wrap gap-x-6 gap-y-2">
					{#each data.content.links as link (link._key)}
						<li>
							<a class="link" href={link.href} target="_blank" rel="noreferrer me">
								{link.label}<span class="arrow" aria-hidden="true">↗</span>
							</a>
						</li>
					{/each}
					<li>
						<a class="link" href="mailto:{profile.email}">
							{copy.emailLink}<span class="arrow" aria-hidden="true">↗</span>
						</a>
					</li>
				</ul>
			</div>
		</section>
	</main>

	<footer
		use:reveal
		class="reveal mt-24 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-line pt-5 font-mono text-[11px] text-muted"
	>
		<p data-pipe-end class="flex items-center gap-2.5">
			<span class="status" aria-hidden="true"></span>
			{copy.footerStatus}
		</p>

		<p class="keys hidden items-center gap-3">
			<span><kbd>T</kbd> theme</span>
			<span><kbd>C</kbd> copy email</span>
		</p>

		<p class="text-faint">© {year} {profile.name}</p>
	</footer>
</div>

<style>
	.headline {
		font-size: clamp(1.6rem, 5.4vw, 2.15rem);
		line-height: 1.2;
		font-weight: 500;
		letter-spacing: -0.022em;
	}

	/* The handwritten phrase, with an underline that is drawn in after it lands. */
	.hand {
		position: relative;
		font-family: var(--font-hand);
		font-weight: 700;
		font-size: 1.3em;
		line-height: 0.8;
		letter-spacing: 0;
		color: var(--accent);
		margin-inline: 0.04em 0.1em;
		white-space: nowrap;
		rotate: -2deg;
	}

	.hand svg {
		position: absolute;
		left: -2%;
		bottom: -0.12em;
		width: 104%;
		height: 0.28em;
		overflow: visible;
	}

	.hand path {
		fill: none;
		stroke: currentColor;
		stroke-width: 2.5;
		stroke-linecap: round;
		vector-effect: non-scaling-stroke;
		stroke-dasharray: 130;
		stroke-dashoffset: 130;
		animation: draw 0.9s var(--ease-out-expo) 1.25s forwards;
	}

	@keyframes draw {
		to {
			stroke-dashoffset: 0;
		}
	}

	.edge {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 30;
		height: 4.5rem;
		pointer-events: none;
		background: linear-gradient(to bottom, var(--paper) 12%, transparent);
	}

	.progress {
		position: fixed;
		inset: 0 0 auto 0;
		z-index: 40;
		height: 2px;
		background: var(--accent);
		transform-origin: 0 50%;
	}

	/* Posts: the one under the pointer stays, the rest step back. */
	.post {
		display: block;
		padding: 0.7rem 0.75rem;
		border-radius: 0.5rem;
		transition:
			background-color 0.35s var(--ease-out-expo),
			opacity 0.35s var(--ease-out-expo);
	}

	.read {
		flex: none;
		font-family: var(--font-hand);
		font-size: 1.2rem;
		font-weight: 600;
		line-height: 1.1;
		color: var(--accent);
		opacity: 0;
		translate: -8px 0;
		rotate: -3deg;
		transition:
			opacity 0.3s,
			translate 0.45s var(--ease-spring);
	}

	.title {
		background-image: linear-gradient(var(--ink), var(--ink));
		background-repeat: no-repeat;
		background-position: 0 100%;
		background-size: 0% 1px;
		transition: background-size 0.5s var(--ease-out-expo);
	}

	@media (hover: hover) {
		.posts:has(.post:hover) .post:not(:hover) {
			opacity: 0.5;
		}

		.post:hover {
			background: var(--wash);
		}

		.post:hover .read,
		.post:focus-visible .read {
			opacity: 1;
			translate: 0 0;
		}

		.post:hover .title {
			background-size: 100% 1px;
		}
	}

	/* A margin note pointing at the work list. */
	.note {
		position: absolute;
		top: 4.1rem;
		right: -9.5rem;
		font-family: var(--font-hand);
		font-size: 1.25rem;
		font-weight: 600;
		line-height: 1.05;
		color: var(--muted);
		rotate: 4deg;
	}

	.note svg {
		position: absolute;
		left: -2.4rem;
		top: -0.9rem;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	.chels {
		margin-bottom: 2.2rem;
		font-family: var(--font-hand);
		font-size: 1.5rem;
		font-weight: 700;
		line-height: 0.95;
		color: #0b3fa8;
		rotate: -6deg;
	}

	:global([data-theme='dark']) .chels {
		color: #6f9bff;
	}

	.chess-lead {
		font-weight: 500;
		color: var(--ink);
	}

	.aside {
		font-family: var(--font-hand);
		font-size: 1.3em;
		font-weight: 600;
		line-height: 1;
		color: var(--accent);
		white-space: nowrap;
	}

	.face {
		flex: none;
		width: 30px;
		height: 30px;
		border-radius: 50%;
		object-fit: cover;
		box-shadow: 0 0 0 1px var(--line);
		transition:
			scale 0.45s var(--ease-spring),
			rotate 0.45s var(--ease-spring);
	}

	.name:hover .face {
		scale: 1.9;
		rotate: -6deg;
	}

	/* The bolt from the handle: it strikes once on arrival and again on hover. */
	.bolt {
		color: var(--accent);
		transform-origin: 50% 0;
		animation: strike 0.9s var(--ease-out-expo) 0.9s backwards;
	}

	.name:hover .bolt {
		animation: flicker 0.6s steps(1) 1;
	}

	@keyframes strike {
		0% {
			opacity: 0;
			transform: translateY(-8px) scale(0.6);
		}
		40% {
			opacity: 1;
		}
		55% {
			opacity: 0.3;
		}
		70% {
			opacity: 1;
		}
	}

	@keyframes flicker {
		0%,
		40%,
		80% {
			opacity: 0.25;
		}
		20%,
		60%,
		100% {
			opacity: 1;
		}
	}

	.status {
		position: relative;
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: var(--live);
	}

	.status::after {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: 50%;
		background: var(--live);
		animation: ping 2.4s var(--ease-out-expo) infinite;
	}

	/* Shortcuts are only worth advertising where there is a keyboard. */
	@media (hover: hover) and (min-width: 640px) {
		.keys {
			display: flex;
		}
	}

	kbd {
		display: inline-grid;
		place-items: center;
		min-width: 1.5em;
		height: 1.5em;
		margin-right: 0.35em;
		padding: 0 0.3em;
		border: 1px solid var(--line);
		border-bottom-width: 2px;
		border-radius: 4px;
		font: inherit;
		color: var(--ink);
	}

	/* Thick, spaced dashes instead of hairline rules between stack rows. */
	.stack-row {
		position: relative;
	}

	.stack-row::before,
	.stack-list > .stack-row:last-child::after {
		content: '';
		position: absolute;
		left: 0;
		right: 0;
		height: 2.5px;
		background: repeating-linear-gradient(
			to right,
			var(--line) 0 11px,
			transparent 11px 22px
		);
		pointer-events: none;
	}

	.stack-row::before {
		top: 0;
	}

	.stack-list > .stack-row:last-child::after {
		bottom: 0;
	}

	@media (prefers-reduced-motion: reduce) {
		.bolt,
		.name:hover .bolt,
		.hand path,
		.post,
		.read,
		.title,
		.status::after {
			animation: none;
		}

		.hand path {
			stroke-dashoffset: 0;
		}
	}
</style>
