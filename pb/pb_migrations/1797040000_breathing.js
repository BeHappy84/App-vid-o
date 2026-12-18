/// <reference path="../pb_data/types.d.ts" />
/**
 * Essoufflement et saturation de fin de séance (tâche B12 du backlog, 18/12/2026) —
 * réadaptation respiratoire (BPCO, suites de covid, insuffisance cardiaque essoufflée…).
 *
 * - `programs.ask_dyspnea` : le KINÉ décide de demander l'essoufflement en fin de séance
 *   (échelle de Borg sur 10, comme l'effort perçu de B5).
 * - `programs.dyspnea_alert` : alerte au kiné si l'essoufflement atteint ce niveau (1 à 10) ;
 *   0 = pas d'alerte (par défaut : l'app n'invente pas de seuil).
 * - `programs.ask_spo2` : le kiné demande la saturation lue sur l'oxymètre de pouls.
 * - `programs.spo2_alert` : alerte au kiné si la saturation est AU PLUS ce chiffre (%) ;
 *   0 = pas d'alerte. Le seuil dépend du patient : c'est le kiné (ou le pneumologue) qui le fixe.
 * - `sessions.dyspnea` : « 0 » à « 10 », vide = non renseigné (un nombre PocketBase vaudrait 0
 *   par défaut, et 0 est une vraie réponse : « pas essoufflé du tout »).
 * - `sessions.spo2` : saturation en %, 0 = non donnée.
 * - `alerts.type` gagne `essoufflement_eleve` et `saturation_basse`.
 *
 * Aucune règle d'accès ne change (voir 1797030000_heart_rate.js). Tests :
 * web/tests/rules/rules.test.ts (« essoufflement et saturation »).
 */

const ALERT_TYPES_BEFORE = [
	'douleur_elevee',
	'douleur_en_hausse',
	'inactivite',
	'effort_eleve',
	'fc_elevee'
];
const LEVELS = Array.from({ length: 11 }, (_, i) => String(i));

migrate(
	(app) => {
		const sessions = app.findCollectionByNameOrId('sessions');
		sessions.fields.add(
			new SelectField({ name: 'dyspnea', values: LEVELS, maxSelect: 1, required: false })
		);
		sessions.fields.add(
			new NumberField({ name: 'spo2', onlyInt: true, min: 0, max: 100, required: false })
		);
		app.save(sessions);

		const programs = app.findCollectionByNameOrId('programs');
		programs.fields.add(new BoolField({ name: 'ask_dyspnea', required: false }));
		programs.fields.add(
			new NumberField({ name: 'dyspnea_alert', onlyInt: true, min: 0, max: 10, required: false })
		);
		programs.fields.add(new BoolField({ name: 'ask_spo2', required: false }));
		programs.fields.add(
			new NumberField({ name: 'spo2_alert', onlyInt: true, min: 0, max: 99, required: false })
		);
		app.save(programs);

		const alerts = app.findCollectionByNameOrId('alerts');
		alerts.fields.getByName('type').values = [
			...ALERT_TYPES_BEFORE,
			'essoufflement_eleve',
			'saturation_basse'
		];
		app.save(alerts);
	},
	(app) => {
		const alerts = app.findCollectionByNameOrId('alerts');
		const filter = 'type = "essoufflement_eleve" || type = "saturation_basse"';
		for (const alert of app.findRecordsByFilter('alerts', filter, '', 0, 0)) app.delete(alert);
		alerts.fields.getByName('type').values = ALERT_TYPES_BEFORE;
		app.save(alerts);

		const programs = app.findCollectionByNameOrId('programs');
		for (const name of ['ask_dyspnea', 'dyspnea_alert', 'ask_spo2', 'spo2_alert']) {
			programs.fields.removeByName(name);
		}
		app.save(programs);

		const sessions = app.findCollectionByNameOrId('sessions');
		sessions.fields.removeByName('dyspnea');
		sessions.fields.removeByName('spo2');
		app.save(sessions);
	}
);
