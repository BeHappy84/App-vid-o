/// <reference types="vitest/config" />
import adapter from '@sveltejs/adapter-static';
import { withPwa } from '@vite-pwa/sveltekit';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		// `withPwa` lance lui-même le plugin SvelteKit (`sveltekit()`), puis ajoute la PWA.
		withPwa(
			{
				compilerOptions: {
					// Mode « runes » de Svelte 5 pour tout notre code (pas pour les librairies).
					runes: ({ filename }) =>
						filename.split(/[/\\]/).includes('node_modules') ? undefined : true
				},

				// Build 100 % statique (SPA) : aucune page rendue côté serveur.
				// - Le build va directement dans ../pb/pb_public, que PocketBase sert en production.
				// - `index.html` sert de point d'entrée pour toutes les URL : PocketBase (option
				//   --indexFallback, active par défaut) et Capacitor (phase 7) l'attendent sous ce nom.
				adapter: adapter({
					pages: '../pb/pb_public',
					assets: '../pb/pb_public',
					fallback: 'index.html'
				})
			},
			{
				strategies: 'generateSW',
				registerType: 'autoUpdate',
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
					orientation: 'portrait',
					background_color: '#f7f8f9',
					theme_color: '#1f6f8b',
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
			}
		)
	],
	test: {
		include: ['src/**/*.test.ts'],
		environment: 'node'
	}
});
