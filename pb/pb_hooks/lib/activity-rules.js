/**
 * Activité au quotidien (tâche B6) — règles PURES, sans accès à la base.
 * Utilisées par pb_hooks/daily_activities.pb.js et testées avec Vitest
 * (web/src/lib/activity-rules.test.ts).
 */

/** Combien de jours en arrière le patient peut encore noter ou corriger une activité. */
const MAX_DAYS_BACK = 30;

/** « AAAA-MM-JJ » → nombre de jours depuis l'époque (calendrier pur, sans fuseau). */
function dayNumber(day) {
	const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(day || ''));
	if (!m) return null;
	const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
	const d = new Date(t);
	// Refuse les dates impossibles (2026-02-30…).
	if (d.getUTCDate() !== Number(m[3]) || d.getUTCMonth() !== Number(m[2]) - 1) return null;
	return Math.round(t / 86400000);
}

/** Jour local (heure du serveur) de `now`, au format « AAAA-MM-JJ ». */
function localDay(now) {
	const y = now.getFullYear();
	const mo = String(now.getMonth() + 1).padStart(2, '0');
	const d = String(now.getDate()).padStart(2, '0');
	return `${y}-${mo}-${d}`;
}

/**
 * Le jour est-il accepté ? Pas dans le futur (un jour de tolérance pour un téléphone dans un
 * autre fuseau que le serveur), pas plus de 30 jours en arrière.
 * @returns {string | null} message d'erreur en français, ou null si accepté
 */
function checkDay(day, now) {
	const n = dayNumber(day);
	if (n === null) return 'Date invalide.';
	const today = dayNumber(localDay(now));
	if (n > today + 1) return 'On ne peut pas noter une activité à venir.';
	if (n < today - MAX_DAYS_BACK) return `On ne peut noter que les ${MAX_DAYS_BACK} derniers jours.`;
	return null;
}

module.exports = { MAX_DAYS_BACK, dayNumber, localDay, checkDay };
