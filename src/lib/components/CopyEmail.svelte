<script lang="ts">
	import { untrack } from 'svelte';
	import { isTyping, scramble } from '#lib/motion.ts';

	let { email }: { email: string } = $props();

	const DONE = 'copied to clipboard';

	// svelte-ignore state_referenced_locally
	let shown = $state(email);
	let copied = $state(false);
	let cancel = () => {};
	let reset: ReturnType<typeof setTimeout>;

	$effect(() => {
		const current = email;
		untrack(() => {
			clearTimeout(reset);
			cancel();
			copied = false;
			shown = current;
		});
	});

	async function copy() {
		try {
			await navigator.clipboard.writeText(email);
		} catch {
			// No clipboard access (insecure context or denied): fall back to mail.
			location.href = `mailto:${email}`;
			return;
		}

		clearTimeout(reset);
		cancel();
		copied = true;
		cancel = scramble(shown, DONE, (text) => (shown = text));

		reset = setTimeout(() => {
			copied = false;
			cancel = scramble(shown, email, (text) => (shown = text));
		}, 1900);
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key.toLowerCase() !== 'c') return;
		if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
		copy();
	}

	$effect(() => () => {
		clearTimeout(reset);
		cancel();
	});
</script>

<svelte:window {onkeydown} />

<button type="button" class="email group" class:copied onclick={copy} title="Copy email (C)">
	<span class="sr-only">Copy email address {email}</span>
	<span class="text" aria-hidden="true">{shown}</span>
	<span class="hint" aria-hidden="true">
		<svg width="12" height="12" viewBox="0 0 12 12" fill="none">
			{#if copied}
				<path class="tick" d="M2 6.5 4.8 9 10 3" stroke="currentColor" stroke-width="1.4" />
			{:else}
				<rect x="3.5" y="3.5" width="6.5" height="6.5" rx="1.5" stroke="currentColor" />
				<path d="M2 8V3.25C2 2.56 2.56 2 3.25 2H8" stroke="currentColor" />
			{/if}
		</svg>
	</span>
</button>
<span class="sr-only" role="status">{copied ? 'Email address copied to clipboard' : ''}</span>

<style>
	.email {
		display: inline-flex;
		align-items: center;
		gap: 0.7rem;
		max-width: 100%;
		min-height: 2.6rem;
		text-align: left;
	}

	.text {
		font-family: var(--font-hand);
		font-weight: 600;
		font-size: clamp(1.75rem, 7.6vw, 2.5rem);
		line-height: 1.1;
		overflow-wrap: anywhere;
		background-image: linear-gradient(var(--ink), var(--ink)), linear-gradient(var(--line), var(--line));
		background-repeat: no-repeat;
		background-position:
			0 100%,
			0 100%;
		background-size:
			0% 1px,
			100% 1px;
		padding-bottom: 3px;
		transition:
			background-size 0.6s var(--ease-out-expo),
			color 0.3s;
	}

	.email:hover .text,
	.email:focus-visible .text {
		background-size:
			100% 1px,
			100% 1px;
	}

	.copied .text {
		color: var(--accent);
	}

	.hint {
		display: grid;
		place-items: center;
		flex: none;
		width: 1.6rem;
		height: 1.6rem;
		border-radius: 50%;
		color: var(--muted);
		background: var(--wash);
		transition:
			scale 0.45s var(--ease-spring),
			color 0.3s,
			background-color 0.3s;
	}

	.email:hover .hint {
		scale: 1.12;
		color: var(--ink);
	}

	.email:active .hint {
		scale: 0.9;
	}

	.copied .hint {
		color: #fff;
		background: var(--accent);
	}

	.tick {
		stroke-dasharray: 12;
		stroke-dashoffset: 12;
		animation: draw 0.4s var(--ease-out-expo) 0.05s forwards;
	}

	@keyframes draw {
		to {
			stroke-dashoffset: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.text,
		.hint {
			transition: none;
		}

		.tick {
			animation: none;
			stroke-dashoffset: 0;
		}
	}
</style>
