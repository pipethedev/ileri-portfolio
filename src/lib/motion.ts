export const prefersReducedMotion = () =>
	typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export const easeInOutCubic = (t: number) =>
	t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** True when a key press belongs to a text field and shortcuts should stand down. */
export function isTyping(target: EventTarget | null) {
	if (!(target instanceof HTMLElement)) return false;
	return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

const GLYPHS = 'abcdefghijklmnopqrstuvwxyz0123456789@._/-';

/**
 * Resolves `from` into `to` left to right, with the unresolved tail shown as noise.
 * Returns a function that cancels the animation.
 */
export function scramble(from: string, to: string, set: (text: string) => void, duration = 520) {
	if (prefersReducedMotion()) {
		set(to);
		return () => {};
	}

	const start = performance.now();
	let frame = 0;

	const step = (now: number) => {
		const p = Math.min(1, (now - start) / duration);
		const length = Math.round(from.length + (to.length - from.length) * p);
		const resolved = Math.floor(p * to.length);
		let out = to.slice(0, resolved);
		for (let i = resolved; i < length; i++) {
			out += to[i] === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
		}
		set(p === 1 ? to : out);
		if (p < 1) frame = requestAnimationFrame(step);
	};

	frame = requestAnimationFrame(step);
	return () => cancelAnimationFrame(frame);
}
