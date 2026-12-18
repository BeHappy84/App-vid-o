/**
 * Lecture/écriture en base pour les alertes (chargé avec `require` par alerts.pb.js).
 * Les décisions sont dans alert-rules.js (logique pure, testée) ; ici, seulement les données.
 */
const rules = require(`${__hooks}/lib/alert-rules.js`);

/** « 2026-12-10 18:34:00.000Z » (format PocketBase) → Date, ou null si vide. */
function toDate(value) {
	const s = String(value || '');
	return s ? new Date(s.replace(' ', 'T')) : null;
}

function firstOrNull(app, collection, filter, sort, params) {
	const list = app.findRecordsByFilter(collection, filter, sort, 1, 0, params);
	return list.length > 0 ? list[0] : null;
}

function createAlert(app, patient, alert) {
	const record = new Record(app.findCollectionByNameOrId('alerts'));
	record.set('patient', patient.id);
	record.set('kine', patient.getString('kine'));
	record.set('program_item', alert.programItem || '');
	record.set('type', alert.type);
	record.set('message', alert.message);
	record.set('read', false);
	app.save(record);
}

/**
 * Évalue une séance qui vient d'être enregistrée (séance ET ses exercices déjà en base) :
 * crée les alertes et applique les pauses automatiques, en une transaction.
 * Renvoie le nombre d'alertes créées.
 */
function processSession(app, sessionId) {
	const session = app.findRecordById('sessions', sessionId);
	const program = app.findRecordById('programs', session.getString('program'));
	const patient = app.findRecordById('patients', session.getString('patient'));

	const items = app
		.findRecordsByFilter('session_items', 'session = {:s}', '', 0, 0, { s: session.id })
		.map((si) => {
			const programItem = app.findRecordById('program_items', si.getString('program_item'));
			let title = 'exercice';
			try {
				title = app
					.findRecordById('exercises', programItem.getString('exercise'))
					.getString('title');
			} catch (_) {
				// Exercice supprimé entre-temps : on garde un libellé générique.
			}
			return {
				programItem: programItem.id,
				title,
				pain: si.getInt('pain'),
				itemStatus: programItem.getString('status')
			};
		});

	// Douleurs « après » des 3 dernières séances de ce programme (la nouvelle comprise).
	const recent = app.findRecordsByFilter(
		'sessions',
		'program = {:p}',
		'-performed_at,-created',
		3,
		0,
		{ p: program.id }
	);
	const painAfterHistory = recent.map((s) => s.getInt('pain_after')).reverse();

	const hasUnreadRisingAlert =
		firstOrNull(app, 'alerts', 'patient = {:p} && type = "douleur_en_hausse" && read = false', '', {
			p: patient.id
		}) !== null;

	const result = rules.evaluateSession({
		painAfter: session.getInt('pain_after'),
		threshold: program.getInt('pain_threshold'),
		autoPause: program.getBool('auto_pause_on_pain'),
		date: toDate(session.getString('performed_at')) || new Date(),
		items,
		painAfterHistory,
		hasUnreadRisingAlert,
		effort: rules.parseEffort(session.getString('effort_rpe')),
		effortThreshold: program.getInt('effort_threshold'),
		durationMinutes: session.getInt('duration_minutes'),
		heartRate: session.getInt('heart_rate'),
		hrAlert: program.getInt('hr_alert'),
		dyspnea: rules.parseEffort(session.getString('dyspnea')),
		dyspneaAlert: program.getInt('dyspnea_alert'),
		spo2: session.getInt('spo2'),
		spo2Alert: program.getInt('spo2_alert')
	});

	app.runInTransaction((txApp) => {
		for (const pause of result.pauses) {
			const item = txApp.findRecordById('program_items', pause.programItem);
			item.set('status', 'en_pause');
			item.set('pause_reason', pause.reason);
			txApp.save(item);
		}
		for (const alert of result.alerts) createAlert(txApp, patient, alert);
	});
	return result.alerts.length;
}

/**
 * Inactivité : parcourt les programmes actifs et crée une alerte quand le patient n'a fait
 * aucune séance depuis `inactivity_days_alert` jours. Renvoie le nombre d'alertes créées.
 */
function checkInactivity(app, now) {
	let created = 0;
	const programs = app.findRecordsByFilter('programs', 'active = true', '', 0, 0);
	for (const program of programs) {
		const days = program.getInt('inactivity_days_alert');
		if (days <= 0) continue;
		const patient = app.findRecordById('patients', program.getString('patient'));
		const last = firstOrNull(app, 'sessions', 'patient = {:p}', '-performed_at', {
			p: patient.id
		});
		const lastAlert = firstOrNull(
			app,
			'alerts',
			'patient = {:p} && type = "inactivite"',
			'-created',
			{ p: patient.id }
		);
		const lastSession = last ? toDate(last.getString('performed_at')) : null;
		const check = rules.inactivityCheck({
			lastSession,
			programStart: toDate(program.getString('start_date')),
			days,
			lastInactivityAlert: lastAlert ? toDate(lastAlert.getString('created')) : null,
			now,
			pause: rules.programPause(program.getString('pause_start'), program.getString('pause_end'))
		});
		if (!check.due) continue;
		createAlert(app, patient, {
			type: 'inactivite',
			programItem: '',
			message: rules.inactivityMessage(check.idleDays, days, lastSession !== null, check.afterPause)
		});
		created++;
	}
	return created;
}

module.exports = { processSession, checkInactivity };
