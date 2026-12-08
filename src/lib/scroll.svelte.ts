/**
 * One scroll reading for the whole page, sampled once per frame.
 * `velocity` is smoothed pixels-per-frame: positive while scrolling down.
 */
export const scroll = $state({ y: 0, velocity: 0, progress: 0 });

export function trackScroll() {
	let last = scrollY;
	let velocity = 0;

	let frame = requestAnimationFrame(function tick() {
		const y = scrollY;
		velocity += (y - last - velocity) * 0.16;
		if (Math.abs(velocity) < 0.02) velocity = 0;
		last = y;

		const max = document.documentElement.scrollHeight - innerHeight;
		scroll.y = y;
		scroll.velocity = velocity;
		scroll.progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;

		frame = requestAnimationFrame(tick);
	});

	return () => cancelAnimationFrame(frame);
}
