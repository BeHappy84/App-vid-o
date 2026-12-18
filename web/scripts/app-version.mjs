/**
 * Version de l'interface (mise à jour à chaud, C7) : « AAAAMMJJHHMMSS-abcdef1 » =
 * date du commit (UTC) + début de son identifiant.
 *
 * Pourquoi la date du COMMIT et pas l'heure du build : le même commit construit sur le PC de
 * Nathan (vps.sh deploy, APK) et sur le VPS (mise à jour automatique) donne la même version,
 * donc le téléphone ne retélécharge pas une interface qu'il a déjà. Les versions se comparent
 * par leur date (les fusions dans main se suivent dans le temps).
 *
 * `KINESUIVI_APP_VERSION` force la valeur (tests, build sans Git). Sans Git : « dev » (une
 * interface « dev » ne propose ni n'accepte jamais de mise à jour à chaud).
 */
import { execFileSync } from 'node:child_process';

export const VERSION_PATTERN = /^\d{14}-[0-9a-f]{7}$/;

/**
 * Version depuis une date de commit (secondes Unix) et un identifiant complet.
 * @param {number} commitEpochSeconds
 * @param {string} sha
 */
export function versionFrom(commitEpochSeconds, sha) {
	const d = new Date(commitEpochSeconds * 1000);
	const pad = (/** @type {number} */ n, w = 2) => String(n).padStart(w, '0');
	const stamp =
		pad(d.getUTCFullYear(), 4) +
		pad(d.getUTCMonth() + 1) +
		pad(d.getUTCDate()) +
		pad(d.getUTCHours()) +
		pad(d.getUTCMinutes()) +
		pad(d.getUTCSeconds());
	return `${stamp}-${String(sha).slice(0, 7).toLowerCase()}`;
}

/** Version de l'interface construite depuis `cwd` (dossier du dépôt). */
export function computeAppVersion(cwd = process.cwd(), env = process.env) {
	const forced = (env.KINESUIVI_APP_VERSION ?? '').trim();
	if (forced) return forced;
	try {
		const out = execFileSync('git', ['show', '-s', '--format=%ct %H', 'HEAD'], {
			cwd,
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'ignore']
		}).trim();
		const [epoch, sha] = out.split(' ');
		const version = versionFrom(Number(epoch), sha);
		return VERSION_PATTERN.test(version) ? version : 'dev';
	} catch {
		return 'dev';
	}
}
