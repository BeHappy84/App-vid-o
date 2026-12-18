/// <reference types="@unplugin-pwa/core/vanillajs" />
// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	/** Version de l'interface, fixée au build (vite.config.ts, scripts/app-version.mjs). */
	const __APP_VERSION__: string;
	/** Clé publique de signature des mises à jour à chaud présente au build (C7). */
	const __LIVE_UPDATE_SIGNED__: boolean;
	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
