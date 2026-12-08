import { Chess, type Color, type PieceSymbol, type Square } from 'chess.js';

const VALUE: Record<PieceSymbol, number> = {
	p: 100,
	n: 320,
	b: 330,
	r: 500,
	q: 900,
	k: 20000
};

// Tiny piece-square nudge so the bot develops instead of shuffling.
const PST: Record<PieceSymbol, number[][]> = {
	p: [
		[0, 0, 0, 0, 0, 0, 0, 0],
		[50, 50, 50, 50, 50, 50, 50, 50],
		[10, 10, 20, 30, 30, 20, 10, 10],
		[5, 5, 10, 25, 25, 10, 5, 5],
		[0, 0, 0, 20, 20, 0, 0, 0],
		[5, -5, -10, 0, 0, -10, -5, 5],
		[5, 10, 10, -20, -20, 10, 10, 5],
		[0, 0, 0, 0, 0, 0, 0, 0]
	],
	n: [
		[-50, -40, -30, -30, -30, -30, -40, -50],
		[-40, -20, 0, 0, 0, 0, -20, -40],
		[-30, 0, 10, 15, 15, 10, 0, -30],
		[-30, 5, 15, 20, 20, 15, 5, -30],
		[-30, 0, 15, 20, 20, 15, 0, -30],
		[-30, 5, 10, 15, 15, 10, 5, -30],
		[-40, -20, 0, 5, 5, 0, -20, -40],
		[-50, -40, -30, -30, -30, -30, -40, -50]
	],
	b: [
		[-20, -10, -10, -10, -10, -10, -10, -20],
		[-10, 0, 0, 0, 0, 0, 0, -10],
		[-10, 0, 5, 10, 10, 5, 0, -10],
		[-10, 5, 5, 10, 10, 5, 5, -10],
		[-10, 0, 10, 10, 10, 10, 0, -10],
		[-10, 10, 10, 10, 10, 10, 10, -10],
		[-10, 5, 0, 0, 0, 0, 5, -10],
		[-20, -10, -10, -10, -10, -10, -10, -20]
	],
	r: [
		[0, 0, 0, 0, 0, 0, 0, 0],
		[5, 10, 10, 10, 10, 10, 10, 5],
		[-5, 0, 0, 0, 0, 0, 0, -5],
		[-5, 0, 0, 0, 0, 0, 0, -5],
		[-5, 0, 0, 0, 0, 0, 0, -5],
		[-5, 0, 0, 0, 0, 0, 0, -5],
		[-5, 0, 0, 0, 0, 0, 0, -5],
		[0, 0, 0, 5, 5, 0, 0, 0]
	],
	q: [
		[-20, -10, -10, -5, -5, -10, -10, -20],
		[-10, 0, 0, 0, 0, 0, 0, -10],
		[-10, 0, 5, 5, 5, 5, 0, -10],
		[-5, 0, 5, 5, 5, 5, 0, -5],
		[0, 0, 5, 5, 5, 5, 0, -5],
		[-10, 5, 5, 5, 5, 5, 0, -10],
		[-10, 0, 5, 0, 0, 0, 0, -10],
		[-20, -10, -10, -5, -5, -10, -10, -20]
	],
	k: [
		[-30, -40, -40, -50, -50, -40, -40, -30],
		[-30, -40, -40, -50, -50, -40, -40, -30],
		[-30, -40, -40, -50, -50, -40, -40, -30],
		[-30, -40, -40, -50, -50, -40, -40, -30],
		[-20, -30, -30, -40, -40, -30, -30, -20],
		[-10, -20, -20, -20, -20, -20, -20, -10],
		[20, 20, 0, 0, 0, 0, 20, 20],
		[20, 30, 10, 0, 0, 10, 30, 20]
	]
};

function evaluate(game: Chess, perspective: Color) {
	if (game.isCheckmate()) return game.turn() === perspective ? -100000 : 100000;
	if (game.isDraw()) return 0;

	let score = 0;
	const board = game.board();
	for (let rank = 0; rank < 8; rank++) {
		for (let file = 0; file < 8; file++) {
			const piece = board[rank][file];
			if (!piece) continue;
			const table = PST[piece.type];
			const row = piece.color === 'w' ? rank : 7 - rank;
			const value = VALUE[piece.type] + table[row][file];
			score += piece.color === perspective ? value : -value;
		}
	}
	return score;
}

function orderMoves(game: Chess) {
	return game.moves({ verbose: true }).sort((a, b) => {
		const capture = (b.captured ? VALUE[b.captured] : 0) - (a.captured ? VALUE[a.captured] : 0);
		if (capture) return capture;
		return (b.flags.includes('c') ? 1 : 0) - (a.flags.includes('c') ? 1 : 0);
	});
}

function minimax(game: Chess, depth: number, alpha: number, beta: number, maximizing: boolean, perspective: Color): number {
	if (depth === 0 || game.isGameOver()) return evaluate(game, perspective);

	const moves = orderMoves(game);
	if (maximizing) {
		let best = -Infinity;
		for (const move of moves) {
			game.move(move);
			best = Math.max(best, minimax(game, depth - 1, alpha, beta, false, perspective));
			game.undo();
			alpha = Math.max(alpha, best);
			if (beta <= alpha) break;
		}
		return best;
	}

	let best = Infinity;
	for (const move of moves) {
		game.move(move);
		best = Math.min(best, minimax(game, depth - 1, alpha, beta, true, perspective));
		game.undo();
		beta = Math.min(beta, best);
		if (beta <= alpha) break;
	}
	return best;
}

/** Pick a move for the side to play. Depth 2 is quick and casually sharp. */
export function pickBotMove(fen: string, depth = 2): { from: Square; to: Square; promotion?: 'q' } | null {
	const game = new Chess(fen);
	const perspective = game.turn();
	const moves = orderMoves(game);
	if (!moves.length) return null;

	let bestScore = -Infinity;
	let choices = moves.slice(0, 1);

	for (const move of moves) {
		game.move(move);
		const score = minimax(game, depth - 1, -Infinity, Infinity, false, perspective);
		game.undo();
		if (score > bestScore + 5) {
			bestScore = score;
			choices = [move];
		} else if (Math.abs(score - bestScore) <= 5) {
			choices.push(move);
		}
	}

	const pick = choices[Math.floor(Math.random() * choices.length)];
	return {
		from: pick.from,
		to: pick.to,
		promotion: pick.promotion ? 'q' : undefined
	};
}
