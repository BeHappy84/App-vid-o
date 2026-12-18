/**
 * Mise à jour à chaud dans l'app (C7) : branchement réel (plugin, réseau, navigation).
 * Logique : app-update.ts (décisions) et app-update-sync.ts (déroulé), testées par Vitest.
 * Dans le navigateur, rien : la PWA se met à jour par son service worker.
 */
import { createAppUpdater, type AppUpdateState } from './app-update-sync.ts';
import { isSessionPath } from './app-update.ts';
import { APP_VERSION, LIVE_UPDATE_SIGNED } from './app-version.ts';
import { platform } from './platform.ts';
import { pbUrl } from './pocketbase.ts';

/** Une vérification au plus toutes les 6 h quand l'app revient au premier plan. */
const RECHECK_MS = 6 * 3600 * 1000;

/** État affiché par AppVersion.svelte (réactif). */
export const appUpdate = $state<{ available: boolean; message: string }>({
	available: platform.liveUpdate !== undefined,
	message: ''
});

async function fetchJson(url: string): Promise<unknown> {
	const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(15_000) });
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
	return response.json();
}

let started = false;

/**
 * À appeler une fois, quand le premier écran est affiché (layout racine). `currentPath` donne
 * la page ouverte (pour ne rien faire pendant une séance).
 */
export function startAppUpdates(currentPath: () => string): { navigated(path: string): void } {
	const backend = platform.liveUpdate;
	if (!backend || started || typeof window === 'undefined') return { navigated: () => undefined };
	started = true;
	const updater = createAppUpdater({
		backend,
		signedApp: LIVE_UPDATE_SIGNED,
		running: APP_VERSION,
		serverUrl: pbUrl,
		fetchJson,
		currentPath
	});
	let lastCheck = 0;
	let deferred = false;
	const show = (state: AppUpdateState): void => {
		appUpdate.message = state.rolledBack
			? 'La dernière version n’a pas démarré : l’app est revenue à la version installée.'
			: state.message;
		deferred = state.decision?.action === 'none' && state.decision.reason === 'in-session';
	};
	const check = (): void => {
		lastCheck = Date.now();
		void updater.check().then(show);
	};
	// 1. Tout de suite : l'interface est affichée, on le dit au plugin (sinon retour arrière).
	void updater.ready().then(() => show(updater.state));
	// 2. Un peu plus tard, pour ne pas gêner le premier affichage.
	setTimeout(check, 3000);
	window.addEventListener('online', check);
	document.addEventListener('visibilitychange', () => {
		if (document.visibilityState === 'visible' && Date.now() - lastCheck > RECHECK_MS) check();
	});
	return {
		navigated(path) {
			// Vérification remise pendant la séance : faite dès que le patient en sort.
			if (deferred && !isSessionPath(path)) check();
		}
	};
}
