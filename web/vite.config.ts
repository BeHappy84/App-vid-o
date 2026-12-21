/// <reference types="vitest/config" />
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { withPwa } from '@vite-pwa/sveltekit';
import type { Plugin } from 'vite';
import { defineConfig, loadEnv } from 'vite';
import { existsSync } from 'node:fs';
import { computeAppVersion } from './scripts/app-version.mjs';

/**
 * Deux builds à partir du même code :
 * - par défaut (`npm run build`) : la PWA, dans ../pb/pb_public, servie par PocketBase ;
 * - `--mode native` (`npm run build:native`) : l'app Android/iOS, dans build-native/, que
 *   Capacitor copie dans les projets android/ et ios/. Variables lues dans web/.env.native
 *   (PUBLIC_PB_URL = adresse HTTPS du VPS). Pas de service worker : les fichiers sont déjà
 *   sur le téléphone (cahier des charges, section 12 bis).
 */
export const NATIVE_OUT_DIR = 'build-native';

/**
 * Clé PUBLIQUE de signature des mises à jour à chaud (C7), copiée depuis le VPS par Nathan
 * (docs/DEPLOIEMENT.md). Sans ce fichier, l'app native n'accepte aucune mise à jour à chaud.
 * Lue aussi par capacitor.config.ts. La clé privée n'est JAMAIS dans le dépôt.
 */
export const LIVE_UPDATE_PUBLIC_KEY = 'live-update-public.pem';

export default defineConfig(({ mode }) => {
	const native = mode === 'native';
	const out = native ? NATIVE_OUT_DIR : '../pb/pb_public';
	if (native) checkNativeServerUrl(loadEnv(mode, process.cwd(), 'PUBLIC_').PUBLIC_PB_URL);
	// Options SvelteKit communes aux deux builds.
	const kit = {
		compilerOptions: {
			// Mode « runes » de Svelte 5 pour tout notre code (pas pour les librairies).
			runes: ({ filename }: { filename: string }) =>
				filename.split(/[/\\]/).includes('node_modules') ? undefined : true
		},
		// Build 100 % statique (SPA) : aucune page rendue côté serveur.
		// `index.html` sert de point d'entrée pour toutes les URL : PocketBase (option
		// --indexFallback, active par défaut) et Capacitor l'attendent sous ce nom.
		adapter: adapter({ pages: out, assets: out, fallback: 'index.html' })
	};
	return {
		// Constantes fixées au build : version de l'interface (mise à jour à chaud, écran
		// « À propos ») et présence de la clé publique de signature.
		define: {
			__APP_VERSION__: JSON.stringify(computeAppVersion(process.cwd())),
			__LIVE_UPDATE_SIGNED__: JSON.stringify(existsSync(LIVE_UPDATE_PUBLIC_KEY))
		},
		plugins: native
			? // Natif : SvelteKit seul. Le plugin PWA générerait un service worker même désactivé.
				[sveltekit(kit), noServiceWorkerModule()]
			: // PWA : `withPwa` lance lui-même `sveltekit()`, puis ajoute la PWA.
				[withPwa(kit, pwaOptions())],
		test: {
			include: ['src/**/*.test.ts'],
			environment: 'node'
		}
	};
});

/**
 * Dans l'app native, l'interface est servie depuis le téléphone (https://localhost) : elle doit
 * connaître l'adresse COMPLÈTE du serveur, en HTTPS (Android et iOS refusent le HTTP simple).
 * On arrête le build tout de suite plutôt que de livrer une app qui ne se connecte à rien.
 */
function checkNativeServerUrl(url: string | undefined): void {
	if (!url || !/^https:\/\/[^/]+/.test(url.trim())) {
		throw new Error(
			"Build natif : PUBLIC_PB_URL doit être l'adresse HTTPS du VPS dans web/.env.native " +
				'(copie web/.env.native.example). Valeur actuelle : « ' +
				(url ?? '') +
				' »'
		);
	}
}

/**
 * Build natif : `src/lib/pwa.ts` importe `virtual:pwa-register` (fourni par le plugin PWA).
 * Ce module de remplacement ne fait rien ; de toute façon `platform.canUseServiceWorker`
 * est faux dans l'app native, donc il n'est jamais appelé.
 */
function noServiceWorkerModule(): Plugin {
	const id = 'virtual:pwa-register';
	return {
		name: 'kinesuivi-no-service-worker',
		resolveId: (source) => (source === id ? '\0' + id : undefined),
		load: (key) => (key === '\0' + id ? 'export const registerSW = () => () => {};' : undefined)
	};
}

/** Options de la PWA (build web seulement). */
function pwaOptions(): Parameters<typeof withPwa>[1] {
	return {
		strategies: 'generateSW',
		// Adresse ABSOLUE du service worker : avec la base relative de SvelteKit, une page ouverte
		// directement sur /kine/library cherchait /kine/library/sw.js (renvoyé en HTML → erreur).
		base: '/',
		scope: '/',
		registerType: 'autoUpdate',
		// Taille maximale d'un fichier gardé hors ligne (2 Mo par défaut ; au-delà, le build
		// échoue). 5 Mo = avatar détaillé, téléchargement raisonnable en données mobiles.
		// (L'app native n'a pas de service worker : pas de limite.)
		maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
		// Enregistrement fait à la main (src/lib/pwa.ts), SEULEMENT dans le navigateur :
		// jamais dans l'app native, où les fichiers sont déjà sur le téléphone.
		injectRegister: false,
		kit: { spa: true, adapterFallback: 'index.html' },
		manifest: {
			id: '/',
			name: 'KinéSuivi (prototype)',
			short_name: 'KinéSuivi',
			description: 'Suivi de rééducation entre kiné et patient — prototype, données fictives.',
			lang: 'fr',
			start_url: '/',
			scope: '/',
			display: 'standalone',
			// « any » : la séance a une mise en page couchée (D8, 21/12) ; « portrait » la bloquait dans l'app installée.
			orientation: 'any',
			background_color: '#1b1c1f',
			theme_color: '#121315',
			icons: [
				{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
				{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
				{
					src: '/icons/icon-maskable-512.png',
					sizes: '512x512',
					type: 'image/png',
					purpose: 'maskable'
				}
			]
		},
		generateSW: {
			// L'app elle-même (HTML, JS, CSS, icônes, avatar 3D) est gardée sur le téléphone.
			globPatterns: ['client/**/*.{js,css,html,svg,png,webp,woff2,webmanifest,glb}'],
			// Le plugin ajoute un motif pour les pages pré-rendues ; l'app n'en a aucune (SPA).
			globStrict: false,
			// En production, PocketBase sert l'app ET son API sur la même adresse :
			// l'API (/api/) et l'admin (/_/) ne doivent jamais recevoir la page de l'app.
			navigateFallbackDenylist: [/^\/api\//, /^\/_\//],
			runtimeCaching: [
				{
					// Animations des exercices : gardées une fois vues (section 8), pour
					// fonctionner sans réseau. Un fichier remplacé change de nom chez
					// PocketBase, donc le cache ne sert jamais une ancienne version.
					urlPattern: ({ url }) =>
						url.pathname.startsWith('/api/files/') && url.pathname.endsWith('.glb'),
					handler: 'CacheFirst',
					options: {
						cacheName: 'kinesuivi-animations',
						expiration: { maxEntries: 80, maxAgeSeconds: 90 * 24 * 3600 },
						cacheableResponse: { statuses: [0, 200] }
					}
				},
				{
					// Vignettes des exercices.
					urlPattern: ({ url }) =>
						url.pathname.startsWith('/api/files/') && /\.(png|jpe?g|webp)$/i.test(url.pathname),
					handler: 'StaleWhileRevalidate',
					options: {
						cacheName: 'kinesuivi-vignettes',
						expiration: { maxEntries: 200, maxAgeSeconds: 90 * 24 * 3600 },
						cacheableResponse: { statuses: [0, 200] }
					}
				}
				// Les données (programmes, séances…) ne sont PAS mises en cache : toujours à
				// jour, et rien de médical ne reste dans un cache du navigateur.
			]
		}
	};
}
