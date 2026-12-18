/**
 * Mise à jour « à chaud » de l'app native (tâche C7) : décisions PURES, testées par Vitest.
 * L'orchestration (réseau, plugin) est dans `app-update-sync.ts`, le plugin derrière
 * `platform.ts`.
 *
 * Principe : le VPS publie `/app-update/manifest.json` (version, taille, SHA-256, signature RSA)
 * et `/app-update/bundle-<version>.zip` (l'interface native). L'app télécharge le paquet, le
 * plugin vérifie la signature avec la clé publique embarquée dans l'APK, puis le paquet est
 * utilisé AU PROCHAIN DÉMARRAGE de l'app (jamais de rechargement pendant l'utilisation).
 *
 * Règles (non négociables) :
 * - pas de clé publique dans l'APK → aucune mise à jour (jamais de paquet non signé) ;
 * - seulement une version PLUS RÉCENTE que celle qui tourne (pas de retour en arrière forcé) ;
 * - jamais une interface qui demande une APK plus récente (`minNativeVersion`) ;
 * - jamais un paquet qui a déjà échoué au démarrage (bloqué par le plugin) ;
 * - rien pendant une séance : on attend que le patient en sorte.
 */

/** Manifeste publié par le VPS (servi par PocketBase, jamais mis en cache). */
export const MANIFEST_PATH = '/app-update/manifest.json';

/** « AAAAMMJJHHMMSS-abcdef1 » : date du commit (UTC) + identifiant (scripts/app-version.mjs). */
export const VERSION_PATTERN = /^(\d{14})-([0-9a-f]{7})$/;

export interface UpdateManifest {
	format: 1;
	version: string;
	minNativeVersion: number;
	/** Nom du fichier, toujours `bundle-<version>.zip`, à côté du manifeste. */
	file: string;
	size: number;
	/** SHA-256 du zip, en hexadécimal. */
	checksum: string;
	/** Signature RSA (SHA256withRSA) du zip, en base64. */
	signature: string;
	commit?: string;
	publishedAt?: string;
}

/** Taille maximale acceptée pour un paquet (données mobiles du patient). */
export const MAX_BUNDLE_BYTES = 40 * 1024 * 1024;

/**
 * Compare deux versions : négatif si a est plus ancienne, 0 si identiques, positif si plus
 * récente ; `null` si l'une n'est pas une version publiable (« dev ») ou si deux commits
 * différents ont la même date (cas ambigu : on ne choisit pas).
 */
export function compareVersions(a: string, b: string): number | null {
	const ma = VERSION_PATTERN.exec(a);
	const mb = VERSION_PATTERN.exec(b);
	if (!ma || !mb) return null;
	if (ma[1] === mb[1]) return ma[2] === mb[2] ? 0 : null;
	return ma[1] < mb[1] ? -1 : 1;
}

/** Lit le manifeste du serveur ; `null` s'il manque un champ ou si un champ est suspect. */
export function parseManifest(raw: unknown): UpdateManifest | null {
	if (typeof raw !== 'object' || raw === null) return null;
	const m = raw as Record<string, unknown>;
	if (m.format !== 1) return null;
	if (typeof m.version !== 'string' || !VERSION_PATTERN.test(m.version)) return null;
	if (!Number.isInteger(m.minNativeVersion) || (m.minNativeVersion as number) < 1) return null;
	if (m.file !== `bundle-${m.version}.zip`) return null;
	if (!Number.isInteger(m.size) || (m.size as number) <= 0) return null;
	if ((m.size as number) > MAX_BUNDLE_BYTES) return null;
	if (typeof m.checksum !== 'string' || !/^[0-9a-f]{64}$/.test(m.checksum)) return null;
	if (typeof m.signature !== 'string' || !/^[A-Za-z0-9+/]{100,}={0,2}$/.test(m.signature)) {
		return null;
	}
	return {
		format: 1,
		version: m.version,
		minNativeVersion: m.minNativeVersion as number,
		file: m.file,
		size: m.size as number,
		checksum: m.checksum,
		signature: m.signature,
		...(typeof m.commit === 'string' ? { commit: m.commit } : {}),
		...(typeof m.publishedAt === 'string' ? { publishedAt: m.publishedAt } : {})
	};
}

/**
 * Adresse du manifeste ou du paquet sur le serveur. Seulement en HTTPS : un paquet qui
 * remplace l'interface ne passe jamais en clair. `null` si l'adresse du serveur ne convient pas.
 */
export function updateUrl(serverUrl: string, file: string): string | null {
	let base: URL;
	try {
		base = new URL(serverUrl);
	} catch {
		return null;
	}
	if (base.protocol !== 'https:') return null;
	if (file !== 'manifest.json' && !/^bundle-\d{14}-[0-9a-f]{7}\.zip$/.test(file)) return null;
	return `${base.origin}/app-update/${file}`;
}

/** Le patient est-il en train de faire sa séance ? (pages /patient/seance…) */
export function isSessionPath(pathname: string): boolean {
	return /^\/patient\/seance(\/|$)/.test(pathname);
}

export type NoUpdateReason =
	| 'unsigned-app'
	| 'dev-version'
	| 'in-session'
	| 'no-manifest'
	| 'same-version'
	| 'older-version'
	| 'native-too-old'
	| 'blocked'
	| 'already-next';

export type UpdateDecision =
	| { action: 'none'; reason: NoUpdateReason }
	/** Télécharger (et vérifier) le paquet, puis le choisir pour le prochain démarrage. */
	| { action: 'download'; version: string }
	/** Déjà téléchargé (vérifié à ce moment-là) : seulement le choisir pour le prochain démarrage. */
	| { action: 'activate'; version: string };

export interface UpdateInput {
	/** Clé publique de signature embarquée dans l'APK ? */
	signedApp: boolean;
	/** Version de l'interface qui tourne (constante du build). */
	running: string;
	/** versionCode de l'APK installée. */
	nativeVersion: number;
	manifest: UpdateManifest | null;
	/** Paquets déjà sur le téléphone. */
	downloaded: readonly string[];
	/** Paquets bloqués par le plugin (ils ont fait revenir l'app en arrière). */
	blocked: readonly string[];
	/** Paquet déjà choisi pour le prochain démarrage. */
	next: string | null;
	inSession: boolean;
}

export function decideUpdate(input: UpdateInput): UpdateDecision {
	const none = (reason: NoUpdateReason): UpdateDecision => ({ action: 'none', reason });
	if (!input.signedApp) return none('unsigned-app');
	if (!VERSION_PATTERN.test(input.running)) return none('dev-version');
	if (input.inSession) return none('in-session');
	const m = input.manifest;
	if (!m) return none('no-manifest');
	const order = compareVersions(m.version, input.running);
	if (order === 0) return none('same-version');
	if (order === null || order < 0) return none('older-version');
	if (!Number.isInteger(input.nativeVersion) || m.minNativeVersion > input.nativeVersion) {
		return none('native-too-old');
	}
	if (input.blocked.includes(m.version)) return none('blocked');
	if (input.next === m.version) return none('already-next');
	if (input.downloaded.includes(m.version)) return { action: 'activate', version: m.version };
	return { action: 'download', version: m.version };
}

/** Phrase courte pour l'écran « À propos » (tutoiement, sans jargon). */
export function describeDecision(decision: UpdateDecision): string {
	if (decision.action !== 'none') {
		return 'Nouvelle version prête : elle sera utilisée au prochain démarrage de l’app.';
	}
	switch (decision.reason) {
		case 'same-version':
			return 'Tu as la dernière version.';
		case 'already-next':
			return 'Nouvelle version prête : elle sera utilisée au prochain démarrage de l’app.';
		case 'native-too-old':
			return 'Une nouvelle version existe, mais il faut d’abord installer la nouvelle app.';
		case 'in-session':
			return 'Vérification remise à la fin de ta séance.';
		case 'no-manifest':
			return 'Pas de vérification possible pour le moment (hors ligne ?).';
		case 'blocked':
			return 'La dernière version n’a pas démarré : l’app garde la version d’avant.';
		default:
			return 'Mises à jour automatiques non disponibles sur cette app.';
	}
}
