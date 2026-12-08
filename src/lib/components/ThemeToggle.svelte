<script lang="ts">
	import { isTyping, prefersReducedMotion } from '#lib/motion.ts';

	type Theme = 'light' | 'dark';

	let theme = $state<Theme>('light');
	let turns = $state(0);
	let button: HTMLButtonElement;

	$effect(() => {
		theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
	});

	function toggle() {
		const next: Theme = theme === 'dark' ? 'light' : 'dark';
		turns += 1;

		const apply = () => {
			document.documentElement.dataset.theme = next;
			try {
				localStorage.setItem('theme', next);
			} catch {
				// Private mode: the choice just won't persist.
			}
			theme = next;
		};

		if (!document.startViewTransition || prefersReducedMotion()) {
			apply();
			return;
		}

		// Reveal the new theme through a circle that grows out of the button.
		const rect = button.getBoundingClientRect();
		const x = rect.left + rect.width / 2;
		const y = rect.top + rect.height / 2;
		const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

		document.startViewTransition(apply).ready.then(() => {
			document.documentElement.animate(
				{
					clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`]
				},
				{
					duration: 650,
					easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
					pseudoElement: '::view-transition-new(root)'
				}
			);
		});
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key.toLowerCase() !== 't') return;
		if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
		toggle();
	}
</script>

<svelte:window {onkeydown} />

<button
	bind:this={button}
	type="button"
	onclick={toggle}
	aria-label="Switch to {theme === 'dark' ? 'light' : 'dark'} theme"
	title="Toggle theme (T)"
	class="toggle grid size-8 place-items-center rounded-full text-muted transition-colors duration-300 hover:bg-wash hover:text-ink"
>
	<svg
		width="15"
		height="15"
		viewBox="0 0 16 16"
		fill="none"
		aria-hidden="true"
		style="transform: rotate({turns * 180}deg)"
	>
		<circle cx="8" cy="8" r="6.25" stroke="currentColor" stroke-width="1.5" />
		<path d="M8 1.75a6.25 6.25 0 0 1 0 12.5z" fill="currentColor" />
	</svg>
</button>

<style>
	svg {
		transition: transform 0.7s var(--ease-out-expo);
	}

	.toggle:active svg {
		scale: 0.86;
	}

	@media (prefers-reduced-motion: reduce) {
		svg {
			transition: none;
		}
	}
</style>
