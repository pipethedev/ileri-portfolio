/**
 * Adds `in` to the node the first time it scrolls into view.
 * The look of the entrance is CSS: see `.reveal` and `.stagger` in app.css.
 */
export function reveal(node: HTMLElement, delay = 0) {
	node.style.setProperty('--reveal-delay', `${delay}ms`);

	const observer = new IntersectionObserver(
		([entry]) => {
			if (!entry.isIntersecting) return;
			node.classList.add('in');
			observer.disconnect();
		},
		{ rootMargin: '0px 0px -6% 0px', threshold: 0.05 }
	);
	observer.observe(node);

	return {
		destroy() {
			observer.disconnect();
		}
	};
}
