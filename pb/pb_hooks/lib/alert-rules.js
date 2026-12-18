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
 *   durationMinutes?: number,     // 0 = non renseignée
 *   heartRate?: number,           // FC de fin saisie par le patient, 0 = non donnée
 *   hrAlert?: number,             // seuil de FC du kiné, 0 = pas d'alerte de FC
 *   dyspnea?: number | null,      // essoufflement (Borg 0-10), null = non renseigné (B12)
 *   dyspneaAlert?: number,        // seuil d'essoufflement du kiné, 0 = pas d'alerte
 *   spo2?: number,                // saturation de fin (%), 0 = non donnée (B12)
 *   spo2Alert?: number            // alerte si saturation AU PLUS ce chiffre, 0 = pas d'alerte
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

	// 4. FC de fin de séance au seuil fixé par le kiné ou au-dessus (B11) : information
	// seulement, aucune pause, aucun message au patient. Seuil 0 = pas d'alerte de FC.
	if (heartRateAtAlert(input.heartRate, input.hrAlert)) {
		const effort = typeof input.effort === 'number' ? `, effort ressenti ${input.effort}/10` : '';
		alerts.push({
			type: 'fc_elevee',
			programItem: '',
			message:
				`Fréquence cardiaque de fin ${input.heartRate}/min lors de la séance du ${day}${effort} ` +
				`(seuil fixé : ${input.hrAlert}/min).`
		});
	}

	// 5. Essoufflement au seuil fixé par le kiné ou au-dessus (B12) : information seulement.
	if (effortAtThreshold(input.dyspnea, input.dyspneaAlert)) {
		alerts.push({
			type: 'essoufflement_eleve',
			programItem: '',
			message:
				`Essoufflement ${input.dyspnea}/10 en fin de séance le ${day}${spo2Text(input.spo2)} ` +
				`(seuil fixé : ${input.dyspneaAlert}/10).`
		});
	}

	// 6. Saturation de fin au seuil fixé par le kiné ou en dessous (B12) : information
	// seulement, aucune pause, aucun message au patient (ses consignes viennent du kiné).
	if (spo2AtAlert(input.spo2, input.spo2Alert)) {
		const dyspnea = typeof input.dyspnea === 'number' ? `, essoufflement ${input.dyspnea}/10` : '';
		alerts.push({
			type: 'saturation_basse',
			programItem: '',
			message:
				`Saturation de fin ${input.spo2} % le ${day}${dyspnea} ` +
				`(seuil fixé : ${input.spo2Alert} % ou moins).`
		});
	}

	return { alerts, pauses };
}

function spo2Text(spo2) {
	return typeof spo2 === 'number' && spo2 > 0 ? `, saturation ${spo2} %` : '';
}

/** Saturation au seuil du kiné ou en dessous ; non donnée (0) ou seuil 0 = jamais. */
function spo2AtAlert(spo2, threshold) {
	return (
		typeof threshold === 'number' &&
		threshold > 0 &&
		typeof spo2 === 'number' &&
		spo2 > 0 &&
		spo2 <= threshold
	);
}

/** FC de fin au seuil du kiné ou au-dessus ; FC non donnée (0) ou seuil 0 = jamais. */
function heartRateAtAlert(heartRate, threshold) {
	return (
		typeof threshold === 'number' &&
		threshold > 0 &&
		typeof heartRate === 'number' &&
		heartRate > 0 &&
		heartRate >= threshold
	);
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

/** Jour du calendrier « AAAA-MM-JJ » d'un instant, dans le fuseau du serveur (TZ=Europe/Paris). */
function localDay(date) {
	const y = date.getFullYear();
	const m = String(date.getMonth() + 1).padStart(2, '0');
	const d = String(date.getDate()).padStart(2, '0');
	return `${y}-${m}-${d}`;
}

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * Pause datée du programme (champs `pause_start` / `pause_end`, dates PocketBase ou
 * « AAAA-MM-JJ »). Renvoie null si la pause est absente ou incohérente (une seule date, fin
 * avant début) : dans le doute, l'app se comporte comme sans pause.
 *
 * @returns {{ start: string, end: string, resume: Date } | null} `resume` = lendemain de la
 *   fin, à minuit dans le fuseau du serveur.
 */
function programPause(pauseStart, pauseEnd) {
	const a = DAY_RE.exec(String(pauseStart || ''));
	const b = DAY_RE.exec(String(pauseEnd || ''));
	if (!a || !b) return null;
	const start = `${a[1]}-${a[2]}-${a[3]}`;
	const end = `${b[1]}-${b[2]}-${b[3]}`;
	if (end < start) return null;
	return { start, end, resume: new Date(Number(b[1]), Number(b[2]) - 1, Number(b[3]) + 1) };
}

/**
 * Inactivité : aucune séance depuis `days` jours (depuis le début du programme s'il n'y en a
 * aucune). Une seule alerte tant qu'il n'y a pas de nouvelle séance.
 *
 * Pause datée du kiné (B10) : aucune alerte pendant la pause ; après, le décompte repart du
 * lendemain de la fin de pause (le patient n'a pas « manqué » les jours où le kiné l'a mis au
 * repos).
 *
 * @param {{ lastSession: Date | null, programStart: Date | null, days: number,
 *   lastInactivityAlert: Date | null, now: Date,
 *   pause?: { start: string, end: string, resume: Date } | null }} input
 * @returns {{ due: boolean, idleDays: number, afterPause: boolean }}
 */
function inactivityCheck(input) {
	let since = input.lastSession || input.programStart;
	if (!since || input.days <= 0) return { due: false, idleDays: 0, afterPause: false };
	const pause = input.pause || null;
	let afterPause = false;
	if (pause) {
		const today = localDay(input.now);
		if (today >= pause.start && today <= pause.end) {
			return { due: false, idleDays: 0, afterPause: false };
		}
		if (today > pause.end && pause.resume.getTime() > since.getTime()) {
			since = pause.resume;
			afterPause = true;
		}
	}
	const idleDays = Math.floor((input.now.getTime() - since.getTime()) / DAY_MS);
	if (idleDays < input.days) return { due: false, idleDays, afterPause };
	// Déjà signalé depuis la dernière séance (ou le début du programme) : on ne répète pas.
	if (input.lastInactivityAlert && input.lastInactivityAlert.getTime() >= since.getTime()) {
		return { due: false, idleDays, afterPause };
	}
	return { due: true, idleDays, afterPause };
}

function inactivityMessage(idleDays, days, hasSession, afterPause) {
	if (afterPause) {
		return `Aucune séance depuis la fin de la pause, il y a ${idleDays} jours (seuil fixé : ${days} jours).`;
	}
	return hasSession
		? `Aucune séance depuis ${idleDays} jours (seuil fixé : ${days} jours).`
		: `Aucune séance depuis le début du programme, il y a ${idleDays} jours (seuil fixé : ${days} jours).`;
}

module.exports = {
	atThreshold,
	dayMonth,
	isRising,
	effortAtThreshold,
	heartRateAtAlert,
	spo2AtAlert,
	parseEffort,
	evaluateSession,
	inactivityCheck,
	inactivityMessage,
	localDay,
	programPause
};
