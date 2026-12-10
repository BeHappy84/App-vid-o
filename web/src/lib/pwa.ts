/**
 * Service worker de la PWA (installation sur l'écran d'accueil, fonctionnement hors ligne).
 *
 * Il n'est enregistré que dans le navigateur, en production : jamais dans l'app native
 * (Capacitor embarque déjà les fichiers) ni pendant le développement (le cache gênerait).
 */
import { dev } from '$app/env';
import { platform } from './platform.ts';

export async function registerServiceWorker(): Promise<void> {
	if (dev || !platform.canUseServiceWorker) return;
	try {
		const { registerSW } = await import('virtual:pwa-register');
		registerSW({ immediate: true });
	} catch (err) {
		// Sans service worker, l'app fonctionne quand même (en ligne).
		console.warn('Service worker non enregistré', err);
	}
}
