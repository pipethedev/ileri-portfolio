<script lang="ts">
	import { Chess as Engine, type Move, type PieceSymbol, type Square } from 'chess.js';
	import { scale } from 'svelte/transition';
	import { pickBotMove } from '#lib/chess-bot.ts';
	import { prefersReducedMotion } from '#lib/motion.ts';

	/**
	 * Collapsed: a postage-stamp board with a warming-up knight.
	 * Expanded: a proper game. You play White, a small bot plays Black.
	 *
	 * The squares are a fixed 8×8 grid; the pieces live in a layer on top and
	 * keep their identity from move to move, so they slide instead of blinking
	 * from square to square. Move by tapping or by dragging.
	 */

	let { invite }: { invite: string } = $props();

	// One solid set for both sides, told apart by colour, so the two armies
	// are the same weight and size.
	const GLYPH: Record<PieceSymbol, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
	const NAME: Record<PieceSymbol, string> = {
		k: 'king',
		q: 'queen',
		r: 'rook',
		b: 'bishop',
		n: 'knight',
		p: 'pawn'
	};

	const FILES = 'abcdefgh';
	const PATH: [number, number][] = [
		[1, 0],
		[2, 2],
		[0, 3],
		[1, 5],
		[2, 3],
		[0, 2],
		[1, 0]
	];

	interface Piece {
		id: number;
		type: PieceSymbol;
		color: 'w' | 'b';
		square: Square;
	}

	const fileOf = (square: Square) => FILES.indexOf(square[0]);
	const rankOf = (square: Square) => Number(square[1]) - 1;
	const squareName = (file: number, rank: number) => `${FILES[file]}${rank + 1}` as Square;

	function setUp(engine: Engine): Piece[] {
		let id = 0;
		return engine
			.board()
			.flat()
			.filter((cell) => cell !== null)
			.map((cell) => ({ id: id++, type: cell.type, color: cell.color, square: cell.square }));
	}

	// The rules engine is not reactive; what the board shows is kept beside it.
	let engine = new Engine();
	let pieces = $state<Piece[]>(setUp(engine));
	let turn = $state<'w' | 'b'>('w');
	let over = $state(false);
	let check = $state(false);
	let result = $state('');

	let open = $state(false);
	let selected = $state<Square | null>(null);
	let lastMove = $state<{ from: Square; to: Square } | null>(null);
	let thinking = $state(false);
	let boardEl = $state<HTMLElement>();
	let root: HTMLElement | undefined;

	// Idle knight on the collapsed stamp.
	let step = $state(0);
	let flying = $state(false);
	const idle = $derived(PATH[step]);

	const pieceAt = (square: Square) => pieces.find((piece) => piece.square === square);

	// Where the selected piece may go. Recomputed when the turn comes back, so
	// a piece picked up while the bot is thinking is ready the moment it moves.
	const targets = $derived.by(() => {
		if (!selected || turn !== 'w' || over) return [] as Square[];
		return engine.moves({ square: selected, verbose: true }).map((move) => move.to);
	});

	const status = $derived(
		over ? result : thinking ? 'thinking…' : check ? 'check. your move' : 'your move'
	);

	const kingInCheck = $derived(
		check ? pieces.find((piece) => piece.type === 'k' && piece.color === turn)?.square : undefined
	);

	/** Brings the pieces on screen in line with a move the engine has made. */
	function apply(move: Move) {
		const taken = move.captured
			? // en passant takes the pawn beside, not the square landed on
				move.flags.includes('e')
				? (`${move.to[0]}${move.from[1]}` as Square)
				: move.to
			: null;

		let next = pieces.filter((piece) => piece.square !== taken);
		next = next.map((piece) =>
			piece.square === move.from ? { ...piece, square: move.to, type: move.promotion ?? piece.type } : piece
		);

		// Castling moves the rook as well.
		const castle = move.flags.includes('k') ? ['h', 'f'] : move.flags.includes('q') ? ['a', 'd'] : null;
		if (castle) {
			const rank = move.from[1];
			next = next.map((piece) =>
				piece.square === `${castle[0]}${rank}` ? { ...piece, square: `${castle[1]}${rank}` as Square } : piece
			);
		}

		pieces = next;
		lastMove = { from: move.from, to: move.to };
		turn = engine.turn();
		check = engine.inCheck();
		over = engine.isGameOver();
		if (over) {
			result = engine.isCheckmate() ? (turn === 'w' ? 'bot wins' : 'you win') : 'draw';
		}
	}

	function tryMove(from: Square, to: Square) {
		let move: Move;
		try {
			move = engine.move({ from, to, promotion: 'q' });
		} catch {
			return false;
		}
		apply(move);
		selected = null;
		playBot();
		return true;
	}

	let botTimer: ReturnType<typeof setTimeout>;

	function playBot() {
		if (over || engine.turn() !== 'b') return;
		thinking = true;
		// Let your piece finish its slide before the reply sets off.
		botTimer = setTimeout(
			() => {
				const choice = pickBotMove(engine.fen(), 2);
				if (choice) apply(engine.move({ ...choice, promotion: choice.promotion ?? 'q' }));
				thinking = false;
			},
			prefersReducedMotion() ? 60 : 420
		);
	}

	function reset() {
		clearTimeout(botTimer);
		engine = new Engine();
		pieces = setUp(engine);
		turn = 'w';
		over = false;
		check = false;
		result = '';
		selected = null;
		lastMove = null;
		thinking = false;
	}

	function expand() {
		open = true;
		queueMicrotask(() =>
			root?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'nearest' })
		);
	}

	function fold() {
		open = false;
		selected = null;
	}

	// ── Moving: tap a piece then a square, or drag the piece there ──────────

	let drag = $state<{ id: number; x: number; y: number } | null>(null);
	let press: { x: number; y: number; square: Square; id: number } | null = null;
	let swallowClick = false;

	function squareUnder(x: number, y: number): Square | null {
		if (!boardEl) return null;
		const box = boardEl.getBoundingClientRect();
		const file = Math.floor(((x - box.left) / box.width) * 8);
		const rank = 7 - Math.floor(((y - box.top) / box.height) * 8);
		return file < 0 || file > 7 || rank < 0 || rank > 7 ? null : squareName(file, rank);
	}

	function onSquare(square: Square) {
		if (swallowClick || over) return;
		if (selected && targets.includes(square)) {
			tryMove(selected, square);
			return;
		}
		const piece = pieceAt(square);
		selected = piece?.color === 'w' && selected !== square ? square : null;
	}

	function onpointerdown(event: PointerEvent) {
		if (over || event.button !== 0) return;
		const square = squareUnder(event.clientX, event.clientY);
		const piece = square && pieceAt(square);
		if (!square || !piece || piece.color !== 'w') return;
		press = { x: event.clientX, y: event.clientY, square, id: piece.id };
		addEventListener('pointermove', onpointermove);
		addEventListener('pointerup', onpointerup, { once: true });
		addEventListener('pointercancel', onpointerup, { once: true });
	}

	function onpointermove(event: PointerEvent) {
		if (!press) return;
		const x = event.clientX - press.x;
		const y = event.clientY - press.y;
		// A few pixels of slack, so a slightly wobbly tap is still a tap.
		if (!drag && Math.hypot(x, y) < 6) return;
		selected = press.square;
		drag = { id: press.id, x, y };
	}

	function onpointerup(event: PointerEvent) {
		removeEventListener('pointermove', onpointermove);
		if (drag && press) {
			const square = squareUnder(event.clientX, event.clientY);
			if (square && targets.includes(square)) tryMove(press.square, square);
			// The click that follows a drag is not a second instruction.
			swallowClick = true;
			setTimeout(() => (swallowClick = false), 0);
		}
		drag = null;
		press = null;
	}

	function hop(event: MouseEvent) {
		event.stopPropagation();
		if (flying) return;
		flying = true;
		step = (step + 1) % (PATH.length - 1);
		setTimeout(() => (flying = false), prefersReducedMotion() ? 0 : 280);
	}

	$effect(() => {
		if (open || prefersReducedMotion()) return;
		const timer = setInterval(() => {
			if (flying) return;
			step = (step + 1) % (PATH.length - 1);
		}, 1400);
		return () => clearInterval(timer);
	});

	$effect(() => {
		if (!open) return;
		const onkey = (event: KeyboardEvent) => {
			if (event.key === 'Escape') fold();
		};
		window.addEventListener('keydown', onkey);
		return () => window.removeEventListener('keydown', onkey);
	});

	$effect(() => () => {
		clearTimeout(botTimer);
		removeEventListener('pointermove', onpointermove);
	});
</script>

<div class="chess" class:open bind:this={root}>
	{#if !open}
		<button type="button" class="stamp" onclick={expand} aria-label="Open chess game against a bot">
			<span class="board mini" aria-hidden="true">
				{#each Array(64) as _, i (i)}
					{@const file = i % 8}
					{@const rank = 7 - Math.floor(i / 8)}
					{@const dark = (file + rank) % 2 === 1}
					<span class="sq" class:dark class:here={idle[0] === file && idle[1] === rank}></span>
				{/each}
				<span class="knight" class:flying style="--f: {idle[0]}; --r: {idle[1]}">♞&#xFE0E;</span>
			</span>
		</button>

		<button type="button" class="invite" onclick={expand}>
			<span class="hand">play me</span>
			<span class="where">vs a small bot</span>
		</button>
		<p class="hint">
			<button type="button" class="ghost" onclick={hop}>tap to warm up</button>
			· then play
		</p>
	{:else}
		<div class="table" role="group" aria-label="Chess game">
			<div class="bar">
				<p class="status" aria-live="polite">{status}</p>
				<div class="actions">
					<button type="button" class="ctrl" onclick={reset}>new</button>
					<button type="button" class="ctrl" onclick={fold}>fold</button>
				</div>
			</div>

			<div
				bind:this={boardEl}
				class="board play"
				class:dragging={drag}
				role="grid"
				tabindex="-1"
				aria-label="Chessboard. You are white."
				{onpointerdown}
			>
				{#each Array(64) as _, i (i)}
					{@const file = i % 8}
					{@const rank = 7 - Math.floor(i / 8)}
					{@const square = squareName(file, rank)}
					{@const piece = pieceAt(square)}
					{@const target = targets.includes(square)}
					<button
						type="button"
						class="sq cell"
						class:dark={(file + rank) % 2 === 1}
						class:selected={selected === square}
						class:last={lastMove?.from === square || lastMove?.to === square}
						class:check={kingInCheck === square}
						class:mine={piece?.color === 'w' && !over}
						class:target
						role="gridcell"
						aria-label={piece
							? `${piece.color === 'w' ? 'white' : 'black'} ${NAME[piece.type]} on ${square}`
							: square}
						onclick={() => onSquare(square)}
					>
						{#if target}
							<span class={piece ? 'ring' : 'dot'} aria-hidden="true"></span>
						{/if}
					</button>
				{/each}

				<div class="pieces" aria-hidden="true">
					{#each pieces as piece (piece.id)}
						{@const held = drag?.id === piece.id}
						<span
							class="piece {piece.color}"
							class:held
							style="--f: {fileOf(piece.square)}; --r: {rankOf(piece.square)}; --dx: {held
								? drag!.x
								: 0}px; --dy: {held ? drag!.y : 0}px"
							out:scale={{ duration: prefersReducedMotion() ? 0 : 180, start: 0.4 }}
						>
							{GLYPH[piece.type]}&#xFE0E;
						</span>
					{/each}
				</div>
			</div>

			<div class="foot">
				<a class="link challenge" href={invite} target="_blank" rel="noreferrer me">
					<span class="hand">challenge me</span>
					<span class="where">on chess.com</span>
					<span class="arrow" aria-hidden="true">↗</span>
				</a>
				<p class="hint">you’re white · tap or drag · esc folds</p>
			</div>
		</div>
	{/if}
</div>

<style>
	.chess {
		display: grid;
		justify-items: start;
		gap: 0.65rem;
	}

	.chess.open {
		width: min(100%, 22rem);
	}

	.stamp {
		padding: 0;
		border: 0;
		background: none;
		border-radius: 0.35rem;
	}

	/* Eight equal columns AND eight equal rows: without the rows, a row is as
	   tall as whatever sits in it, and the board goes uneven. */
	.board {
		position: relative;
		display: grid;
		grid-template-columns: repeat(8, minmax(0, 1fr));
		grid-template-rows: repeat(8, minmax(0, 1fr));
		aspect-ratio: 1;
		border-radius: 0.35rem;
		overflow: hidden;
		background: color-mix(in srgb, var(--ink) 88%, #5c4030);
		box-shadow:
			0 1px 0 color-mix(in srgb, var(--ink) 18%, transparent),
			0 8px 18px rgb(0 0 0 / 0.14);
	}

	.board.mini {
		width: 9.5rem;
	}

	.board.play {
		width: 100%;
		/* Sizes below are in shares of the board's own width. */
		container-type: inline-size;
		touch-action: manipulation;
		user-select: none;
		-webkit-user-select: none;
		-webkit-tap-highlight-color: transparent;
	}

	.sq {
		min-width: 0;
		min-height: 0;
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

	.cell {
		position: relative;
		display: grid;
		place-items: center;
		padding: 0;
		border: 0;
		border-radius: 0;
		cursor: default;
		transition: box-shadow 0.15s;
	}

	/* Only your own pieces capture the touch (for dragging); anywhere else on
	   the board a finger can still scroll the page. */
	.cell.mine {
		cursor: grab;
		touch-action: none;
	}

	.cell.target {
		cursor: pointer;
	}

	.dragging .cell {
		cursor: grabbing;
	}

	.cell:focus-visible {
		outline: 2px solid var(--accent);
		outline-offset: -2px;
		border-radius: 0;
	}

	/* The last move is tinted; the selected square is ringed; check is red. */
	.cell.last {
		background-image: linear-gradient(
			color-mix(in srgb, var(--accent) 32%, transparent),
			color-mix(in srgb, var(--accent) 32%, transparent)
		);
	}

	.cell.selected {
		box-shadow: inset 0 0 0 0.9cqw var(--accent);
	}

	.cell.check {
		background-image: radial-gradient(circle, rgb(220 40 30 / 0.85) 20%, transparent 72%);
	}

	.dot {
		width: 30%;
		aspect-ratio: 1;
		border-radius: 50%;
		background: color-mix(in srgb, var(--accent) 75%, transparent);
		animation: appear 0.18s var(--ease-spring) backwards;
	}

	/* A piece that can be taken gets a ring instead of a dot. */
	.ring {
		position: absolute;
		inset: 6%;
		border-radius: 50%;
		border: 0.8cqw solid color-mix(in srgb, var(--accent) 80%, transparent);
		animation: appear 0.18s var(--ease-spring) backwards;
	}

	@keyframes appear {
		from {
			scale: 0.4;
			opacity: 0;
		}
	}

	/* Pieces sit in their own layer and are moved by translating them, so a
	   move is a slide and a drag follows the finger exactly. */
	.pieces {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}

	.piece {
		position: absolute;
		top: 0;
		left: 0;
		display: grid;
		place-items: center;
		width: 12.5%;
		height: 12.5%;
		translate: calc(var(--f) * 100% + var(--dx)) calc((7 - var(--r)) * 100% + var(--dy));
		font-size: 9.4cqw;
		line-height: 1;
		paint-order: stroke fill;
		transition:
			translate 0.22s cubic-bezier(0.3, 0.8, 0.3, 1),
			scale 0.18s var(--ease-spring);
	}

	.piece.w {
		color: #fbf7ee;
		-webkit-text-stroke: 0.55cqw #2a241c;
	}

	.piece.b {
		color: #1b1814;
		-webkit-text-stroke: 0.3cqw rgb(255 255 255 / 0.28);
	}

	/* In the hand: lifted, above everything, and glued to the pointer. */
	.piece.held {
		z-index: 2;
		scale: 1.22;
		transition: scale 0.18s var(--ease-spring);
		filter: drop-shadow(0 0.8cqw 0.8cqw rgb(0 0 0 / 0.35));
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

	.table {
		display: grid;
		gap: 0.7rem;
		width: 100%;
	}

	.bar {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 1rem;
		width: 100%;
	}

	.status {
		font-family: var(--font-hand);
		font-size: 1.35rem;
		font-weight: 700;
		line-height: 1;
		color: var(--accent);
		rotate: -2deg;
	}

	.actions {
		display: flex;
		gap: 0.75rem;
	}

	.ctrl,
	.ghost {
		font-family: var(--font-mono);
		font-size: 11px;
		color: var(--muted);
		background: none;
		border: 0;
		padding: 0;
		text-decoration: underline;
		text-underline-offset: 0.18em;
		text-decoration-color: var(--line);
	}

	.ctrl:hover,
	.ghost:hover {
		color: var(--ink);
	}

	.invite {
		display: inline-flex;
		align-items: baseline;
		gap: 0.35rem;
		padding: 0;
		border: 0;
		background: none;
		font-size: 0.95rem;
		cursor: pointer;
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

	.challenge {
		display: inline-flex;
		align-items: baseline;
		gap: 0.35rem;
	}

	.foot {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 0.75rem;
		width: 100%;
	}

	.hint {
		font-family: var(--font-mono);
		font-size: 10px;
		color: var(--faint);
		letter-spacing: 0.02em;
	}

	@media (prefers-reduced-motion: reduce) {
		.knight,
		.piece,
		.piece.held {
			transition: none;
		}

		.dot,
		.ring {
			animation: none;
		}
	}
</style>
