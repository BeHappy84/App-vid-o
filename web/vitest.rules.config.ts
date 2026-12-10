import { defineConfig } from 'vitest/config';

/**
 * Tests des règles d'accès PocketBase (phase 1).
 * Ils démarrent un vrai PocketBase sur une base temporaire (voir tests/rules/global-setup.ts) :
 * il faut donc avoir téléchargé le binaire (scripts/get-pocketbase.*).
 */
export default defineConfig({
	test: {
		include: ['tests/rules/**/*.test.ts'],
		globalSetup: ['tests/rules/global-setup.ts'],
		environment: 'node',
		testTimeout: 15_000,
		hookTimeout: 60_000,
		// Une seule base partagée : les fichiers de test s'exécutent l'un après l'autre.
		fileParallelism: false
	}
});
