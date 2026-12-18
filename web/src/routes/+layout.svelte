<script lang="ts">
	// Polices de la charte « Club » (licence OFL), servies par l'app : marchent hors ligne et en
	// natif, sans appel à un service externe. Archivo : axe de largeur (titres condensés).
	import '@fontsource-variable/archivo/wdth.css';
	import '@fontsource/atkinson-hyperlegible-next/400.css';
	import '@fontsource/atkinson-hyperlegible-next/700.css';
	import '../app.css';
	import { afterNavigate, goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import PrototypeBanner from '#lib/components/PrototypeBanner.svelte';
	import { platform } from '#lib/platform.ts';
	import { registerServiceWorker } from '#lib/pwa.ts';
	import { startAppUpdates } from '#lib/app-updater.svelte.ts';
	import { initTheme } from '#lib/theme.svelte.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Couleurs de l'écran (B1b) : posées dès le démarrage, avant la connexion ; suivent le
	// téléphone qui passe en sombre le soir (réglage « automatique »).
	onMount(() => initTheme());

	// Écran de lancement (app.html) : il s'efface seul en CSS en 0,6 s ; on le retire ensuite de
	// la page (rien n'attend ce retrait : l'app est déjà utilisable dessous).
	onMount(() => {
		const timer = setTimeout(() => document.getElementById('ks-splash')?.remove(), 900);
		return () => clearTimeout(timer);
	});

	onMount(() => {
		void registerServiceWorker();
		// App native : toucher un rappel de séance ouvre l'accueil patient (la connexion est
		// demandée si besoin, comme pour toute page de l'espace patient).
		platform.onReminderOpened(() => void goto('/patient'));
	});

	// App native (C7) : l'écran est affiché → on prévient le plugin de mise à jour à chaud
	// (sinon il revient seul aux écrans de l'APK), puis on cherche une nouvelle version, jamais
	// pendant une séance. Les écrans enfants sont montés avant ce onMount.
	let updates: { navigated(path: string): void } | undefined;
	onMount(() => {
		updates = startAppUpdates(() => window.location.pathname);
	});
	afterNavigate(({ to }) => {
		if (to) updates?.navigated(to.url.pathname);
	});
</script>

<PrototypeBanner />

{@render children()}
