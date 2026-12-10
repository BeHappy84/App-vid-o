<script lang="ts">
	import '../app.css';
	import PrototypeBanner from '#lib/PrototypeBanner.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<PrototypeBanner />

<main>
	{@render children()}
</main>

<style>
	main {
		max-width: 60rem;
		margin: 0 auto;
		padding: 1.5rem calc(1rem + var(--safe-right)) calc(2rem + var(--safe-bottom))
			calc(1rem + var(--safe-left));
	}
</style>
