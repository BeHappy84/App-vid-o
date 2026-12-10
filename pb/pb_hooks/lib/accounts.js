/**
 * Outils partagés par les routes d'activation des comptes patients
 * (chargé avec `require` depuis patient_accounts.pb.js : PocketBase isole chaque gestionnaire,
 * le code commun doit donc vivre dans un module).
 */

/** Même alphabet que la génération des codes (migration initiale) : pas de 0/O, 1/I/L. */
const CODE_RE = /^[A-HJKMNP-Z2-9]{8}$/;
/** Doit rester identique au motif du champ `users.username` (migration 1796940000). */
const USERNAME_RE = /^[a-z0-9][a-z0-9._-]{2,29}$/;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;

/** Limite des essais ratés par adresse IP (contre les essais de codes au hasard). */
const MAX_FAILURES = 20;
const WINDOW_SECONDS = 15 * 60;

/** « abcd efgh », « ABCD-EFGH » → « ABCDEFGH ». */
function normalizeCode(raw) {
	return String(raw == null ? '' : raw)
		.toUpperCase()
		.replace(/[\s-]/g, '');
}

function normalizeUsername(raw) {
	return String(raw == null ? '' : raw)
		.trim()
		.toLowerCase();
}

/** Réponse d'erreur au format PocketBase (lu par le SDK : `err.response.data`). */
function fail(e, status, message, fields) {
	const data = {};
	for (const key in fields || {}) data[key] = { code: 'validation_invalid', message: fields[key] };
	return e.json(status, { status: status, message: message, data: data });
}

function failureKey(e) {
	return 'kinesuivi_activation_failures_' + e.realIP();
}

function isBlocked(e) {
	const entry = $app.store().get(failureKey(e));
	if (!entry) return false;
	if (Date.now() / 1000 - entry.start > WINDOW_SECONDS) {
		$app.store().remove(failureKey(e));
		return false;
	}
	return entry.count >= MAX_FAILURES;
}

function recordFailure(e) {
	const key = failureKey(e);
	const now = Date.now() / 1000;
	const entry = $app.store().get(key);
	if (!entry || now - entry.start > WINDOW_SECONDS) {
		$app.store().set(key, { count: 1, start: now });
	} else {
		$app.store().set(key, { count: entry.count + 1, start: entry.start });
	}
}

/** Invitation utilisable (existe, pas utilisée, pas expirée) ou null. */
function findValidInvitation(code) {
	if (!CODE_RE.test(code)) return null;
	let invitation;
	try {
		invitation = $app.findFirstRecordByData('invitations', 'code', code);
	} catch (_) {
		return null;
	}
	if (invitation.getBool('used')) return null;
	if (invitation.getDateTime('expires_at').unix() <= new DateTime().unix()) return null;
	return invitation;
}

function usernameTaken(username, exceptUserId) {
	try {
		const existing = $app.findFirstRecordByData('users', 'username', username);
		return existing.id !== exceptUserId;
	} catch (_) {
		return false;
	}
}

module.exports = {
	USERNAME_RE,
	PASSWORD_MIN,
	PASSWORD_MAX,
	normalizeCode,
	normalizeUsername,
	fail,
	isBlocked,
	recordFailure,
	findValidInvitation,
	usernameTaken
};
