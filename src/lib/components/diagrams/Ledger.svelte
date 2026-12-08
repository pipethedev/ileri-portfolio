<script lang="ts">
	import { fly } from 'svelte/transition';
	import { Tween } from 'svelte/motion';
	import { cubicOut } from 'svelte/easing';
	import { prefersReducedMotion } from '#lib/motion.ts';

	/**
	 * Moving money once. Each tap sends the same request; the first one posts a
	 * debit and a matching credit, and a repeat that arrives while it is still
	 * in flight is recognised by its idempotency key and dropped.
	 * Amounts are illustrative.
	 */

	let { active = false }: { active?: boolean } = $props();

	const AMOUNT = 5000;
	const naira = new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 });

	interface Entry {
		id: number;
		kind: 'posted' | 'duplicate' | 'topup';
		text: string;
	}

	let wallet = $state(120000);
	let safelock = $state(40000);
	let flying = $state(false);
	let entries = $state<Entry[]>([]);
	let dropped = $state(0);
	let serial = 0;

	const quick = () => prefersReducedMotion();
	const shownWallet = new Tween(120000, { duration: 600, easing: cubicOut });
	const shownSafelock = new Tween(40000, { duration: 600, easing: cubicOut });

	$effect(() => {
		shownWallet.set(wallet, { duration: quick() ? 0 : 600 });
		shownSafelock.set(safelock, { duration: quick() ? 0 : 600 });
	});

	const note = (kind: Entry['kind'], text: string) => {
		entries = [{ id: ++serial, kind, text }, ...entries].slice(0, 3);
	};

	let timers: ReturnType<typeof setTimeout>[] = [];
	const after = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms));

	function save() {
		// A second tap while the first is in flight carries the same key.
		if (flying) {
			dropped += 1;
			note('duplicate', 'same idempotency key · ignored');
			return;
		}

		if (wallet < AMOUNT) {
			wallet += 100000;
			note('topup', `top-up · CR wallet ₦${naira.format(100000)}`);
			return;
		}

		flying = true;
		after(quick() ? 0 : 900, () => {
			wallet -= AMOUNT;
			safelock += AMOUNT;
			flying = false;
			note('posted', `DR wallet ₦${naira.format(AMOUNT)} · CR safelock ₦${naira.format(AMOUNT)}`);
		});
	}

	// Show one transfer on opening, so it is clear what the button does.
	$effect(() => {
		if (!active) return;
		after(500, save);
		return () => {
			timers.forEach(clearTimeout);
			timers = [];
			flying = false;
		};
	});
</script>

<div>
	<div class="flex items-stretch gap-2.5">
		<div class="account">
			<p class="label">Wallet</p>
			<p class="amount">₦{naira.format(Math.round(shownWallet.current))}</p>
		</div>

		<div class="wire" aria-hidden="true">
			<span class="track"></span>
			{#if flying}
				<span class="coin">₦</span>
			{/if}
		</div>

		<div class="account" class:landed={!flying && entries[0]?.kind === 'posted'}>
			<p class="label">Safelock</p>
			<p class="amount">₦{naira.format(Math.round(shownSafelock.current))}</p>
		</div>
	</div>

	<div class="mt-3.5 flex items-center justify-between gap-3">
		<button type="button" class="send" onclick={save}>
			Save ₦{naira.format(AMOUNT)}
		</button>
		<p class="nudge" aria-hidden="true">
			{dropped === 0 ? 'now double-tap it' : `${dropped} duplicate${dropped === 1 ? '' : 's'} caught`}
		</p>
	</div>

	<ul class="mt-3.5 grid h-[3.6rem] content-start gap-1 overflow-hidden font-mono text-[11px]" aria-live="polite">
		{#each entries as entry (entry.id)}
			<li class="entry {entry.kind}" in:fly={{ y: -10, duration: quick() ? 0 : 260 }}>
				<span class="mark" aria-hidden="true">{entry.kind === 'duplicate' ? '×' : '✓'}</span>
				<span class="truncate">{entry.text}</span>
			</li>
		{/each}
	</ul>
</div>

<style>
	.account {
		flex: 1;
		min-width: 0;
		padding: 0.6rem 0.7rem;
		border: 1px solid var(--line);
		border-radius: 0.6rem;
		transition:
			border-color 0.4s,
			background-color 0.4s;
	}

	.account.landed {
		animation: landed 0.9s var(--ease-out-expo);
	}

	@keyframes landed {
		0% {
			border-color: var(--live);
			background: color-mix(in srgb, var(--live) 16%, transparent);
		}
	}

	.label {
		font-family: var(--font-mono);
		font-size: 10px;
		color: var(--faint);
	}

	.amount {
		margin-top: 0.15rem;
		font-size: 1.05rem;
		font-weight: 500;
		letter-spacing: -0.01em;
		font-variant-numeric: tabular-nums;
	}

	.wire {
		position: relative;
		flex: none;
		width: 18%;
		min-width: 2.5rem;
	}

	.track {
		position: absolute;
		inset: 50% 0 auto 0;
		border-top: 1px dashed var(--faint);
	}

	.coin {
		position: absolute;
		top: 50%;
		left: 0;
		display: grid;
		place-items: center;
		width: 1.25rem;
		height: 1.25rem;
		border-radius: 50%;
		background: var(--accent);
		color: #fff;
		font-size: 10px;
		font-weight: 600;
		translate: -50% -50%;
		animation: cross 0.9s cubic-bezier(0.6, 0, 0.3, 1) forwards;
	}

	@keyframes cross {
		to {
			left: 100%;
			rotate: 360deg;
		}
	}

	/* A physical button: it stands proud of its edge and sinks when pressed. */
	.send {
		--edge: color-mix(in srgb, var(--ink) 55%, var(--paper));
		padding: 0.45rem 0.95rem;
		border-radius: 999px;
		background: var(--ink);
		color: var(--paper);
		font-size: 13px;
		font-weight: 500;
		translate: 0 -3px;
		box-shadow:
			0 4px 0 var(--edge),
			0 9px 12px -4px rgb(0 0 0 / 0.3);
		transition:
			translate 0.08s ease-out,
			box-shadow 0.08s ease-out;
	}

	.send:hover {
		translate: 0 -4px;
		box-shadow:
			0 5px 0 var(--edge),
			0 12px 14px -4px rgb(0 0 0 / 0.3);
	}

	.send:active {
		translate: 0 1px;
		box-shadow:
			0 0 0 var(--edge),
			0 2px 3px -1px rgb(0 0 0 / 0.3);
	}

	/* No outlines in the dark: panels are told apart by tone alone. */
	:global([data-theme='dark']) .account {
		border-color: transparent;
		background: rgb(255 255 255 / 0.04);
	}

	.nudge {
		font-family: var(--font-hand);
		font-size: 1.1rem;
		font-weight: 600;
		line-height: 1;
		color: var(--accent);
		rotate: -3deg;
	}

	.entry {
		display: flex;
		gap: 0.5rem;
		min-width: 0;
		color: var(--muted);
	}

	.entry:not(:first-child) {
		color: var(--faint);
	}

	.mark {
		flex: none;
		color: var(--live);
	}

	.duplicate,
	.duplicate .mark {
		color: var(--accent);
	}

	@media (prefers-reduced-motion: reduce) {
		.coin {
			animation-duration: 0.01s;
		}

		.account.landed {
			animation: none;
		}

		.send {
			transition: none;
		}
	}
</style>
