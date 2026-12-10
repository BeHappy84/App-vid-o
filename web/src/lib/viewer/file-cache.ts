/**
 * Cache des animations d'exercices DANS L'APP NATIVE (cahier des charges, section 12 bis :
 * « les clips sont téléchargés depuis le serveur puis gardés en cache »).
 *
 * Dans la PWA, c'est le service worker qui s'en charge (vite.config.ts, « kinesuivi-animations »).
 * L'app native n'a pas de service worker : on utilise directement le Cache Storage de la
 * webview, avec la même stratégie « cache d'abord ». Un fichier remplacé par le kiné change de
 * nom chez PocketBase, donc le cache ne sert jamais une ancienne animation.
 *
 * Seuls les fichiers d'exercices (`/api/files/…`) sont gardés : jamais les données (programmes,
 * séances), rien de médical ne reste dans un cache.
 */

export const FILE_CACHE_NAME = 'kinesuivi-animations';
export const FILE_CACHE_MAX_ENTRIES = 80;

/** Sous-ensemble de CacheStorage (remplaçable dans les tests). */
export interface CacheBackend {
	open(name: string): Promise<{
		match(url: string): Promise<Response | undefined>;
		put(url: string, response: Response): Promise<void>;
		keys(): Promise<readonly { url: string }[]>;
		delete(url: string): Promise<boolean>;
	}>;
}

export function isCacheableFile(url: string): boolean {
	try {
		return new URL(url, 'https://localhost').pathname.startsWith('/api/files/');
	} catch {
		return false;
	}
}

/**
 * Renvoie une fonction `fetch` qui garde les fichiers d'exercices. Sans cache disponible
 * (navigateur, ou webview qui ne le propose pas), c'est le `fetch` normal.
 */
export function createCachedFetch(cacheStorage: CacheBackend | undefined, fetchFn: typeof fetch) {
	if (!cacheStorage) return fetchFn;
	return async (input: string, init?: RequestInit): Promise<Response> => {
		if (!isCacheableFile(input)) return fetchFn(input, init);
		let cache: Awaited<ReturnType<CacheBackend['open']>> | null = null;
		try {
			cache = await cacheStorage.open(FILE_CACHE_NAME);
			const hit = await cache.match(input);
			if (hit) return hit;
		} catch {
			cache = null; // cache indisponible (stockage plein…) : simple téléchargement
		}
		const response = await fetchFn(input, init);
		if (cache && response.ok) {
			try {
				await cache.put(input, response.clone());
				// On garde les plus récents : les clés sont dans l'ordre d'ajout.
				const keys = await cache.keys();
				for (const old of keys.slice(0, Math.max(0, keys.length - FILE_CACHE_MAX_ENTRIES))) {
					await cache.delete(old.url);
				}
			} catch {
				// Pas grave : le fichier sera retéléchargé la prochaine fois.
			}
		}
		return response;
	};
}
