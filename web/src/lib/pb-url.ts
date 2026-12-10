/**
 * Adresse réelle du serveur PocketBase, à partir de PUBLIC_PB_URL.
 *
 * Cas particulier du test sur téléphone en Wi-Fi (`npm run dev:lan`) : le fichier .env dit
 * `http://127.0.0.1:8090`, mais « 127.0.0.1 » désigne toujours l'appareil lui-même. Sur le
 * téléphone, cela viserait le téléphone et non le PC. Si la page a été ouverte via l'adresse
 * du PC (ex. http://192.168.1.20:5173), on vise donc PocketBase sur cette même machine.
 * Jamais dans l'app native : son adresse est toujours une vraie URL (VPS).
 */
const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]', '::1']);

export function isLoopback(hostname: string): boolean {
	return LOOPBACK.has(hostname.toLowerCase());
}

/**
 * @param configured PUBLIC_PB_URL (déjà validée, sans « / » final) ; vide = même origine
 * @param pageHostname nom d'hôte de la page ouverte (`location.hostname`)
 */
export function resolvePbUrl(configured: string, pageHostname: string, isNative: boolean): string {
	if (configured === '') return '/';
	const url = new URL(configured);
	if (!isNative && isLoopback(url.hostname) && pageHostname !== '' && !isLoopback(pageHostname)) {
		url.hostname = pageHostname;
	}
	return url.toString().replace(/\/+$/, '');
}
