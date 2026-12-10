/**
 * Couche « plateforme » : TOUT ce qui diffère entre la PWA (navigateur) et l'app native
 * (Capacitor, phase 7) passe par ce module. Le reste de l'app ne doit jamais tester
 * lui-même s'il tourne dans un navigateur ou dans une app.
 *
 * Pourquoi une fabrique `createPlatform(env)` plutôt que des fonctions qui lisent `window`
 * directement ? Pour pouvoir tester ce code avec Vitest (sans navigateur) en lui passant
 * un faux environnement. L'instance utilisée par l'app est `platform`, en bas du fichier.
 *
 * Capacitor n'est pas encore installé : on le détecte via l'objet global `Capacitor` qu'il
 * injecte dans la page native. Ainsi, aucun code à réécrire le jour où on l'ajoute.
 */

export type PlatformName = 'web' | 'android' | 'ios';

/** Sous-ensemble de l'objet global injecté par Capacitor dans l'app native. */
interface CapacitorGlobal {
	isNativePlatform?: () => boolean;
	getPlatform?: () => string;
}

/** Stockage clé/valeur simple (préférences, petit état local). */
export interface KeyValueStorage {
	get(key: string): string | null;
	set(key: string, value: string): void;
	remove(key: string): void;
}

/** Ce dont la couche plateforme a besoin de son environnement (injectable pour les tests). */
export interface PlatformEnv {
	capacitor?: CapacitorGlobal;
	storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
	open?: (url: string, target: string, features: string) => unknown;
	hasServiceWorker?: boolean;
	/** Origine de la page, pour distinguer liens internes et externes. */
	origin?: string;
	/** `navigator.vibrate` (absent sur iPhone : simplement ignoré). */
	vibrate?: (pattern: number | number[]) => boolean;
	/** `navigator.wakeLock.request('screen')` quand le navigateur le permet. */
	requestWakeLock?: () => Promise<{ release(): Promise<void> }>;
	/** `window.print` (boîte d'impression / PDF du navigateur). */
	print?: () => void;
}

export interface Platform {
	readonly name: PlatformName;
	readonly isNative: boolean;
	/** Le service worker (cache PWA) ne doit tourner que dans le navigateur, jamais en natif. */
	readonly canUseServiceWorker: boolean;
	readonly storage: KeyValueStorage;
	/** Vrai si l'URL sort de l'app (autre origine, mailto:, tel:…). */
	isExternalUrl(url: string): boolean;
	/** Ouvre un lien externe dans le navigateur du téléphone (ou un nouvel onglet en PWA). */
	openExternal(url: string): void;
	/** Petite vibration (fin du temps de repos). Sans effet si l'appareil ne sait pas faire. */
	vibrate(pattern: number | number[]): void;
	/**
	 * Garde l'écran allumé pendant la séance (le patient pose son téléphone pour faire
	 * l'exercice). Renvoie la fonction qui rend la main ; sans effet si non disponible.
	 */
	keepScreenOn(): Promise<() => void>;
	/**
	 * Impression (ou « Enregistrer en PDF ») possible ? Non dans l'app native : la webview
	 * Android n'a pas de boîte d'impression (phase 7 : plugin d'impression si besoin).
	 */
	readonly canPrint: boolean;
	print(): void;
}

/** Préfixe de toutes nos clés de stockage, pour ne pas se mélanger avec d'autres données. */
export const STORAGE_PREFIX = 'kinesuivi:';

function detectName(capacitor: CapacitorGlobal | undefined): PlatformName {
	if (!capacitor?.isNativePlatform?.()) return 'web';
	const name = capacitor.getPlatform?.();
	return name === 'android' || name === 'ios' ? name : 'web';
}

/** Stockage en mémoire : repli quand localStorage est absent ou bloqué (navigation privée…). */
function createMemoryStorage(): KeyValueStorage {
	const data = new Map<string, string>();
	return {
		get: (key) => data.get(key) ?? null,
		set: (key, value) => void data.set(key, value),
		remove: (key) => void data.delete(key)
	};
}

function createStorage(backend: PlatformEnv['storage']): KeyValueStorage {
	if (!backend) return createMemoryStorage();
	const memory = createMemoryStorage();
	// localStorage peut lever une exception (quota plein, mode privé) : on ne plante jamais l'app.
	return {
		get(key) {
			try {
				return backend.getItem(STORAGE_PREFIX + key);
			} catch {
				return memory.get(key);
			}
		},
		set(key, value) {
			try {
				backend.setItem(STORAGE_PREFIX + key, value);
			} catch {
				memory.set(key, value);
			}
		},
		remove(key) {
			try {
				backend.removeItem(STORAGE_PREFIX + key);
			} catch {
				memory.remove(key);
			}
		}
	};
}

export function createPlatform(env: PlatformEnv = {}): Platform {
	const name = detectName(env.capacitor);
	const isNative = name !== 'web';
	const origin = env.origin ?? 'http://localhost';

	const isExternalUrl = (url: string): boolean => {
		try {
			return new URL(url, origin).origin !== origin;
		} catch {
			return false;
		}
	};

	return {
		name,
		isNative,
		canUseServiceWorker: !isNative && env.hasServiceWorker === true,
		// Phase 7 : en natif, on pourra brancher ici @capacitor/preferences sans toucher au reste.
		storage: createStorage(env.storage),
		isExternalUrl,
		openExternal(url) {
			// En natif, Capacitor ouvre les cibles `_blank` dans le navigateur système ;
			// phase 7 : remplacer par le plugin @capacitor/browser si besoin.
			// `noopener` empêche la page ouverte de contrôler notre app.
			env.open?.(url, '_blank', 'noopener,noreferrer');
		},
		vibrate(pattern) {
			// Phase 7 : en natif, plugin @capacitor/haptics.
			try {
				env.vibrate?.(pattern);
			} catch {
				// ignoré : simple confort
			}
		},
		canPrint: !isNative && env.print !== undefined,
		print() {
			if (!isNative) env.print?.();
		},
		async keepScreenOn() {
			// Phase 7 : en natif, plugin de maintien de l'écran allumé si besoin.
			try {
				const lock = await env.requestWakeLock?.();
				return () => void lock?.release().catch(() => undefined);
			} catch {
				return () => undefined; // refusé (batterie faible…) : pas grave
			}
		}
	};
}

/** Lit l'environnement réel (navigateur ou webview native). Sans `window` (tests, build) : env vide. */
function readBrowserEnv(): PlatformEnv {
	if (typeof window === 'undefined') return {};
	let storage: PlatformEnv['storage'];
	try {
		storage = window.localStorage;
	} catch {
		storage = undefined;
	}
	return {
		capacitor: (window as unknown as { Capacitor?: CapacitorGlobal }).Capacitor,
		storage,
		open: (url, target, features) => window.open(url, target, features),
		hasServiceWorker: 'serviceWorker' in navigator,
		origin: window.location.origin,
		vibrate: 'vibrate' in navigator ? (p) => navigator.vibrate(p) : undefined,
		requestWakeLock:
			'wakeLock' in navigator ? () => navigator.wakeLock.request('screen') : undefined,
		print: () => window.print()
	};
}

/** Instance unique utilisée par toute l'app. */
export const platform: Platform = createPlatform(readBrowserEnv());
