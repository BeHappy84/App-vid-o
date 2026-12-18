<script lang="ts">
	// Polices de la charte « Club » (licence OFL), servies par l'app : marchent hors ligne et en
	// natif, sans appel à un service externe. Archivo : axe de largeur (titres condensés).
	import '@fontsource-variable/archivo/wdth.css';
	import '@fontsource/atkinson-hyperlegible-next/400.css';
	import '@fontsource/atkinson-hyperlegible-next/700.css';
	import '../app.css';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import PrototypeBanner from '#lib/components/PrototypeBanner.svelte';
	import { platform } from '#lib/platform.ts';
	import { registerServiceWorker } from '#lib/pwa.ts';
	import { initTheme } from '#lib/theme.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Couleurs de l'écran (B1b) : posées dès le démarrage, avant la connexion ; suivent le
	// téléphone qui passe en sombre le soir (réglage « automatique »).
	onMount(() => initTheme());

	onMount(() => {
		void registerServiceWorker();
		// App native : toucher un rappel de séance ouvre l'accueil patient (la connexion est
		// demandée si besoin, comme pour toute page de l'espace patient).
		platform.onReminderOpened(() => void goto('/patient'));
	});
</script>

<PrototypeBanner />

{@render children()}
