/**
 * Compression et cache des réponses HTTP (tâche A5, téléphones modestes et réseau lent) —
 * règles PURES, sans accès à PocketBase. Utilisées par pb_hooks/http.pb.js et testées avec
 * Vitest (web/src/lib/http-rules.test.ts).
 */

/**
 * Compresser cette réponse (gzip) ? Oui pour l'app (HTML, JS, CSS, JSON de l'API) ; non pour
 * les fichiers envoyés (animations, vignettes : déjà compacts, et téléchargés par morceaux) et
 * pour le temps réel (flux continu).
 */
function shouldCompress(path) {
	const p = String(path || '');
	if (p.startsWith('/api/files/') || p.startsWith('/api/realtime')) return false;
	if (/\.(png|jpe?g|webp|gif|glb|woff2|zip)$/i.test(p)) return false;
	return true;
}

/**
 * En-tête Cache-Control de l'app servie par PocketBase (null = ne rien imposer, l'API et les
 * fichiers gardent leur comportement). Les fichiers de `/_app/immutable/` portent une empreinte
 * dans leur nom : gardés un an. La page et le service worker sont toujours revérifiés, pour
 * qu'une mise à jour arrive tout de suite.
 */
function cacheControl(path) {
	const p = String(path || '');
	if (p.startsWith('/api/') || p.startsWith('/_/')) return null;
	if (p.startsWith('/_app/immutable/')) return 'public, max-age=31536000, immutable';
	// Paquet de mise à jour de l'app native (C7) : un nom par version, jamais réécrit. Le
	// manifeste (/app-update/manifest.json) reste en « no-cache » : toujours revérifié.
	if (/^\/app-update\/bundle-\d{14}-[0-9a-f]{7}\.zip$/.test(p)) {
		return 'public, max-age=31536000, immutable';
	}
	return 'no-cache';
}

module.exports = { shouldCompress, cacheControl };
