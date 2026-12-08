import { scramble } from '#lib/motion.ts';

/** Resolves the node's text out of noise the first time it scrolls into view. */
export function decode(node: HTMLElement) {
	const text = node.textContent ?? '';
	let cancel = () => {};

	const observer = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			observer.disconnect();
			cancel = scramble('', text, (value) => (node.textContent = value), 700);
		},
		{ rootMargin: '0px 0px -12% 0px' }
	);
	observer.observe(node);

	return {
		destroy() {
			observer.disconnect();
			cancel();
			node.textContent = text;
		}
	};
}
