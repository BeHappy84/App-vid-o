/**
 * Règles d'alerte (cahier des charges, section 7.3) — logique PURE, sans accès à la base.
 *
 * Utilisée par pb_hooks/alerts.pb.js (dans PocketBase) et testée avec Vitest
 * (web/src/lib/alert-rules.test.ts). Aucune autre règle : le système ne touche JAMAIS aux
 * séries, répétitions ou charges. La seule action automatique est la mise en pause d'un
 * exercice, et seulement si le kiné a activé la pause automatique sur le programme.
 */

/** Douleur au seuil du kiné ou au-dessus (règle « ≥ »). */
function atThreshold(pain, threshold) {
	return typeof pain === 'number' && pain >= threshold;
}

/** Date courte « JJ/MM » (heure locale du serveur). */
function dayMonth(date) {
	const d = String(date.getDate()).padStart(2, '0');
	const m = String(date.getMonth() + 1).padStart(2, '0');
	return `${d}/${m}`;
}

/** Les 3 dernières douleurs « après » (ordre chronologique) sont-elles strictement croissantes ? */
function isRising(painAfterChrono) {
	if (painAfterChrono.length < 3) return false;
	const [a, b, c] = painAfterChrono.slice(-3);
	return a < b && b < c;
}

/**
 * Alertes et pauses déclenchées par une séance qui vient d'être enregistrée.
 *
 * @param {{
 *   painAfter: number,
 *   threshold: number,
 *   autoPause: boolean,
 *   date: Date,
 *   items: Array<{ programItem: string, title: string, pain: number, itemStatus: string }>,
 *   painAfterHistory: number[],   // douleurs « après » du programme, chronologiques, séance comprise
 *   hasUnreadRisingAlert: boolean,
 *   effort?: number | null,       // effort perçu CR10 (0-10), null = non renseigné
 *   effortThreshold?: number,     // seuil du kiné, 0 = pas d'alerte d'effort
 *   durationMinutes?: number      // 0 = non renseignée
 * }} input
 * @returns {{
 *   alerts: Array<{ type: string, programItem: string, message: string }>,
 *   pauses: Array<{ programItem: string, reason: string }>
 * }}
 */
function evaluateSession(input) {
	const alerts = [];
	const pauses = [];
	const day = dayMonth(input.date);
	const painAfterHigh = atThreshold(input.painAfter, input.threshold);

	// 1. Douleur élevée pendant un exercice : une alerte par exercice concerné (+ pause).
	const painful = input.items.filter((i) => atThreshold(i.pain, input.threshold));
	for (const item of painful) {
		const pause = input.autoPause && item.itemStatus === 'actif';
		if (pause) {
			pauses.push({ programItem: item.programItem, reason: `Douleur ${item.pain}/10 le ${day}` });
		}
		let message = `Douleur ${item.pain}/10 pendant « ${item.title} » (séance du ${day}).`;
		if (pause) message += ' Exercice mis en pause automatiquement.';
		if (painAfterHigh) message += ` Douleur après la séance : ${input.painAfter}/10.`;
		alerts.push({ type: 'douleur_elevee', programItem: item.programItem, message });
	}

	// 1 bis. Douleur après la séance élevée, sans exercice précis : alerte sans pause.
	if (painAfterHigh && painful.length === 0) {
		alerts.push({
			type: 'douleur_elevee',
			programItem: '',
			message: `Douleur ${input.painAfter}/10 après la séance du ${day}.`
		});
	}

	// 2. Douleur en hausse sur les 3 dernières séances : information seulement, aucune pause.
	// Pas de nouvelle alerte tant que la précédente n'a pas été lue (évite d'en empiler).
	if (isRising(input.painAfterHistory) && !input.hasUnreadRisingAlert) {
		const last = input.painAfterHistory.slice(-3).map((p) => `${p}/10`);
		alerts.push({
			type: 'douleur_en_hausse',
			programItem: '',
			message: `Douleur après séance en hausse sur les 3 dernières séances : ${last.join(' → ')}.`
		});
	}

	// 3. Effort ressenti au seuil fixé par le kiné ou au-dessus : information seulement (le
	// kiné ajuste lui-même s'il le juge utile), aucune pause. Seuil 0 = pas d'alerte d'effort.
	if (effortAtThreshold(input.effort, input.effortThreshold)) {
		const duration = input.durationMinutes > 0 ? `, durée ${input.durationMinutes} min` : '';
		alerts.push({
			type: 'effort_eleve',
			programItem: '',
			message:
				`Effort ressenti ${input.effort}/10 lors de la séance du ${day}${duration} ` +
				`(seuil fixé : ${input.effortThreshold}/10).`
		});
	}

	return { alerts, pauses };
}

/** Effort perçu au seuil du kiné ou au-dessus ; seuil absent ou 0 = jamais. */
function effortAtThreshold(effort, threshold) {
	return (
		typeof threshold === 'number' &&
		threshold > 0 &&
		typeof effort === 'number' &&
		effort >= threshold
	);
}

/** Valeur du champ `effort_rpe` ("0" … "10", "" = non renseigné) → nombre ou null. */
function parseEffort(value) {
	if (value === null || value === undefined || value === '') return null;
	const n = Number(value);
	return Number.isInteger(n) && n >= 0 && n <= 10 ? n : null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Inactivité : aucune séance depuis `days` jours (depuis le début du programme s'il n'y en a
 * aucune). Une seule alerte tant qu'il n'y a pas de nouvelle séance.
 *
 * @param {{ lastSession: Date | null, programStart: Date | null, days: number,
 *   lastInactivityAlert: Date | null, now: Date }} input
 * @returns {{ due: boolean, idleDays: number }}
 */
function inactivityCheck(input) {
	const since = input.lastSession || input.programStart;
	if (!since || input.days <= 0) return { due: false, idleDays: 0 };
	const idleDays = Math.floor((input.now.getTime() - since.getTime()) / DAY_MS);
	if (idleDays < input.days) return { due: false, idleDays };
	// Déjà signalé depuis la dernière séance (ou le début du programme) : on ne répète pas.
	if (input.lastInactivityAlert && input.lastInactivityAlert.getTime() >= since.getTime()) {
		return { due: false, idleDays };
	}
	return { due: true, idleDays };
}

function inactivityMessage(idleDays, days, hasSession) {
	return hasSession
		? `Aucune séance depuis ${idleDays} jours (seuil fixé : ${days} jours).`
		: `Aucune séance depuis le début du programme, il y a ${idleDays} jours (seuil fixé : ${days} jours).`;
}

module.exports = {
	atThreshold,
	dayMonth,
	isRising,
	effortAtThreshold,
	parseEffort,
	evaluateSession,
	inactivityCheck,
	inactivityMessage
};
