<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import PrototypeBanner from '#lib/components/PrototypeBanner.svelte';
	import { registerServiceWorker } from '#lib/pwa.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	onMount(() => {
		void registerServiceWorker();
	});
</script>

<PrototypeBanner />

{@render children()}
