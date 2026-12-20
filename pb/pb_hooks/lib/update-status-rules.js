/**
 * État de la dernière mise à jour automatique, montré aux kinés (C12, 20/12/2026) — règles
 * PURES, testées par web/src/lib/update-status-rules.test.ts.
 *
 * Le fichier est écrit par deploy/server/auto-update.sh (update-lib.sh : `update_status_json`).
 * On n'en garde que des champs au format connu ; la cause est un code d'une liste fermée, traduit
 * ici en phrase courte. Rien d'autre ne sort (ni chemin, ni message brut, ni journal).
 */

const CAUSES = {
	build: 'la construction de la nouvelle version a échoué',
	assemblage: 'l’assemblage de la nouvelle version a échoué',
	demarrage: 'la nouvelle version n’a pas démarré, l’ancienne a été remise en ligne',
	preparation: 'la préparation de la mise à jour a échoué'
};

const SHA = /^[0-9a-f]{40}$/;
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

/**
 * `raw` : contenu du fichier déjà lu en JSON (ou null) ; `runningCommit` : commit de la version
 * qui tourne (fichier COMMIT de la version, '' inconnu). Renvoie null (rien à montrer) ou l'état
 * public. Un commit refusé qui est en fait celui en ligne (réussi ensuite) n'est pas montré.
 */
function publicUpdateStatus(raw, runningCommit) {
	if (!raw || typeof raw !== 'object' || raw.state !== 'failed') return null;
	const failed = String(raw.failedCommit || '');
	if (!SHA.test(failed)) return null;
	if (runningCommit && failed === runningCommit) return null;
	const attempts = Number(raw.attempts);
	const max = Number(raw.maxAttempts);
	if (!Number.isInteger(attempts) || attempts < 1 || attempts > 999) return null;
	if (!Number.isInteger(max) || max < 1 || max > 999) return null;
	const at = String(raw.failedAt || '');
	if (!ISO.test(at) || Number.isNaN(Date.parse(at))) return null;
	const key = String(raw.cause);
	const cause = Object.prototype.hasOwnProperty.call(CAUSES, key) ? CAUSES[key] : null;
	if (!cause) return null;
	const online = SHA.test(String(runningCommit || ''))
		? runningCommit
		: SHA.test(String(raw.onlineCommit || ''))
			? raw.onlineCommit
			: '';
	return {
		failedCommit: failed.slice(0, 7),
		onlineCommit: online ? online.slice(0, 7) : '',
		attempts,
		maxAttempts: max,
		abandoned: attempts >= max,
		failedAt: at,
		cause
	};
}

module.exports = { CAUSES, publicUpdateStatus };
