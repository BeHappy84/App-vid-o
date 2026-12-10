/// <reference types="vitest/config" />
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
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
		})
	],
	test: {
		include: ['src/**/*.test.ts'],
		environment: 'node'
	}
});
