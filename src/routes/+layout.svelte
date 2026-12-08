<script lang="ts">
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<meta name="theme-color" content="#f5f3ee" media="(prefers-color-scheme: light)" />
	<meta name="theme-color" content="#0d0d0b" media="(prefers-color-scheme: dark)" />
	<meta name="color-scheme" content="light dark" />
	<link rel="icon" href="/me/ileri.jpg" type="image/jpeg" sizes="320x320" />
	<link rel="apple-touch-icon" href="/me/ileri.jpg" />
	<link rel="manifest" href="/manifest.webmanifest" />
	<link rel="sitemap" type="application/xml" title="Sitemap" href="/sitemap.xml" />
</svelte:head>

{@render children()}
