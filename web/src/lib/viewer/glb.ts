/**
 * Téléchargement des fichiers .glb, avec des erreurs compréhensibles.
 *
 * Piège évité : un fichier absent ne renvoie pas toujours une erreur 404. PocketBase (en
 * production) et le serveur de Vite renvoient la page `index.html` pour toute adresse
 * inconnue, avec le code 200. On vérifie donc la « signature » du fichier : un .glb commence
 * toujours par les 4 octets « glTF ».
 */

export type GlbErrorCode = 'not_found' | 'invalid' | 'network' | 'too_large';

export class GlbLoadError extends Error {
	readonly code: GlbErrorCode;
	readonly url: string;
	constructor(code: GlbErrorCode, url: string) {
		super(`${code}: ${url}`);
		this.name = 'GlbLoadError';
		this.code = code;
		this.url = url;
	}
}

/** Au-delà, ce n'est sûrement pas un clip (limite d'envoi : 3 Mo ; l'avatar peut être plus lourd). */
const MAX_BYTES = 30 * 1024 * 1024;

/** Vrai si `buffer` est un glTF binaire (en-tête « glTF », version 2). */
export function isGlb(buffer: ArrayBuffer): boolean {
	if (buffer.byteLength < 12) return false;
	const view = new DataView(buffer);
	return view.getUint32(0, true) === 0x46546c67 && view.getUint32(4, true) === 2;
}

export async function fetchGlb(
	url: string,
	fetchFn: (url: string, init?: RequestInit) => Promise<Response> = (u, i) => fetch(u, i),
	signal?: AbortSignal
): Promise<ArrayBuffer> {
	let response: Response;
	try {
		response = await fetchFn(url, { signal });
	} catch (err) {
		if (signal?.aborted) throw err;
		throw new GlbLoadError('network', url);
	}
	if (response.status === 404) throw new GlbLoadError('not_found', url);
	if (!response.ok) throw new GlbLoadError('network', url);
	const length = Number(response.headers.get('content-length') ?? 0);
	if (length > MAX_BYTES) throw new GlbLoadError('too_large', url);
	const buffer = await response.arrayBuffer();
	if (!isGlb(buffer)) {
		// Page HTML renvoyée à la place d'un fichier absent → « introuvable ».
		const type = response.headers.get('content-type') ?? '';
		throw new GlbLoadError(type.includes('text/html') ? 'not_found' : 'invalid', url);
	}
	return buffer;
}
