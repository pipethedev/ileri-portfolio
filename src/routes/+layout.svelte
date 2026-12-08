<script lang="ts">
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href="/me/ileri.jpg" type="image/jpeg" />
	<link rel="apple-touch-icon" href="/me/ileri.jpg" />
</svelte:head>

{@render children()}
