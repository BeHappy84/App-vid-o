/**
 * Orchestration de la mise à jour à chaud (C7) : appelle le plugin (via `platform.liveUpdate`)
 * et le réseau, les décisions sont dans `app-update.ts`. Tout est injectable pour les tests.
 *
 * Déroulé :
 * 1. `ready()` dès que l'interface est affichée : sans cet appel dans les 10 s, le plugin
 *    revient seul aux écrans de l'APK (version cassée) et bloque le paquet fautif ;
 * 2. puis lecture du manifeste, décision, téléchargement vérifié (signature) et choix du
 *    paquet pour le PROCHAIN démarrage. Jamais de rechargement de l'app en cours d'usage.
 * Une erreur (réseau, signature refusée…) ne gêne jamais l'app : on réessaiera plus tard.
 */
import {
	decideUpdate,
	describeDecision,
	isSessionPath,
	parseManifest,
	updateUrl,
	type UpdateDecision
} from './app-update.ts';

/** Sous-ensemble du plugin @capawesome/capacitor-live-update dont on se sert. */
export interface LiveUpdateBackend {
	ready(): Promise<{
		currentBundleId: string | null;
		previousBundleId: string | null;
		rollback: boolean;
	}>;
	getVersionCode(): Promise<{ versionCode: string }>;
	getDownloadedBundles(): Promise<{ bundleIds: string[] }>;
	getBlockedBundles(): Promise<{ bundleIds: string[] }>;
	getNextBundle(): Promise<{ bundleId: string | null }>;
	downloadBundle(options: {
		bundleId: string;
		url: string;
		checksum: string;
		signature: string;
	}): Promise<void>;
	setNextBundle(options: { bundleId: string | null }): Promise<void>;
}

export interface AppUpdateDeps {
	backend: LiveUpdateBackend;
	/** Clé publique embarquée dans l'APK (constante du build). */
	signedApp: boolean;
	/** Version de l'interface qui tourne. */
	running: string;
	/** Adresse HTTPS du serveur (PUBLIC_PB_URL). */
	serverUrl: string;
	fetchJson: (url: string) => Promise<unknown>;
	currentPath: () => string;
}

export interface AppUpdateState {
	/** Le démarrage précédent a échoué et le plugin est revenu aux écrans de l'APK. */
	rolledBack: boolean;
	decision: UpdateDecision | null;
	message: string;
	error: string | null;
}

export function createAppUpdater(deps: AppUpdateDeps) {
	const state: AppUpdateState = { rolledBack: false, decision: null, message: '', error: null };
	let readyDone: Promise<void> | null = null;
	let running: Promise<AppUpdateState> | null = null;

	/** À appeler une fois l'interface affichée (sinon retour automatique aux écrans de l'APK). */
	function ready(): Promise<void> {
		readyDone ??= deps.backend
			.ready()
			.then((result) => {
				state.rolledBack = result.rollback;
			})
			.catch((err: unknown) => {
				state.error = errorText(err);
			});
		return readyDone;
	}

	async function check(): Promise<AppUpdateState> {
		await ready();
		const manifestUrl = updateUrl(deps.serverUrl, 'manifest.json');
		let manifest = null;
		if (manifestUrl) {
			try {
				manifest = parseManifest(await deps.fetchJson(manifestUrl));
			} catch {
				manifest = null; // hors ligne, serveur arrêté, page HTML au lieu du JSON…
			}
		}
		const [versionCode, downloaded, blocked, next] = await Promise.all([
			deps.backend.getVersionCode(),
			deps.backend.getDownloadedBundles(),
			deps.backend.getBlockedBundles(),
			deps.backend.getNextBundle()
		]);
		const decision = decideUpdate({
			signedApp: deps.signedApp,
			running: deps.running,
			nativeVersion: Number.parseInt(versionCode.versionCode, 10),
			manifest,
			downloaded: downloaded.bundleIds,
			blocked: blocked.bundleIds,
			next: next.bundleId,
			// Relu au dernier moment : le patient a pu ouvrir sa séance entre-temps.
			inSession: isInSession()
		});
		if (decision.action === 'download' && manifest) {
			const url = updateUrl(deps.serverUrl, manifest.file);
			if (!url) throw new Error('Adresse du paquet refusée');
			// Le plugin vérifie la signature avec la clé de l'APK et refuse tout paquet modifié.
			await deps.backend.downloadBundle({
				bundleId: decision.version,
				url,
				checksum: manifest.checksum,
				signature: manifest.signature
			});
		}
		if (decision.action !== 'none') {
			// Dernière vérification : si une séance a commencé pendant le téléchargement, on
			// garde le paquet et on le choisira à la prochaine vérification.
			if (isInSession()) {
				state.decision = { action: 'none', reason: 'in-session' };
				state.message = describeDecision(state.decision);
				return state;
			}
			await deps.backend.setNextBundle({ bundleId: decision.version });
		}
		state.decision = decision;
		state.message = describeDecision(decision);
		state.error = null;
		return state;
	}

	function isInSession(): boolean {
		return isSessionPath(deps.currentPath());
	}

	return {
		state,
		ready,
		/** Vérifie et prépare la mise à jour ; un seul appel à la fois ; ne rejette jamais. */
		check(): Promise<AppUpdateState> {
			running ??= check()
				.catch((err: unknown) => {
					state.error = errorText(err);
					return state;
				})
				.finally(() => {
					running = null;
				});
			return running;
		}
	};
}

function errorText(err: unknown): string {
	return err instanceof Error ? err.message : String(err);
}
