<script lang="ts">
	import '../app.css';
	import PrototypeBanner from '#lib/components/PrototypeBanner.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<PrototypeBanner />

{@render children()}
