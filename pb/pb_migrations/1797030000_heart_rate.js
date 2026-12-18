/// <reference path="../pb_data/types.d.ts" />
/**
 * Fréquence cardiaque de fin de séance (tâche B11 du backlog, 18/12/2026) — réentraînement à
 * l'effort (réadaptation cardiaque et respiratoire).
 *
 * - `programs.ask_heart_rate` : le KINÉ décide de demander la FC au patient en fin de séance
 *   (mesurée au poignet ou lue sur une montre, comme il le lui a appris).
 * - `programs.hr_target_min` / `hr_target_max` : fourchette visée, FIXÉE PAR LE KINÉ (ou le
 *   cardiologue), affichée au patient telle quelle ; 0 = non précisée. L'app ne calcule aucune
 *   zone (pas de formule d'âge ni de Karvonen) : règle 3.
 * - `programs.hr_alert` : alerte au kiné si la FC de fin atteint ou dépasse ce chiffre ;
 *   0 = pas d'alerte (valeur par défaut : l'app n'invente pas de seuil).
 * - `sessions.heart_rate` : FC de fin saisie par le patient (battements/min), 0 = non donnée
 *   (une FC de 0 n'a pas de sens).
 * - `alerts.type` gagne la valeur `fc_elevee`.
 *
 * Aucune règle d'accès ne change : ces champs suivent celles de leur collection (séance créée
 * par le patient et jamais modifiée ; programme modifié par son kiné seulement).
 * Vérifié par web/tests/rules/rules.test.ts (« fréquence cardiaque »).
 */

const ALERT_TYPES_BEFORE = ['douleur_elevee', 'douleur_en_hausse', 'inactivite', 'effort_eleve'];

const bpm = (name) =>
	new NumberField({ name, onlyInt: true, min: 0, max: 250, required: false });

migrate(
	(app) => {
		const sessions = app.findCollectionByNameOrId('sessions');
		sessions.fields.add(bpm('heart_rate'));
		app.save(sessions);

		const programs = app.findCollectionByNameOrId('programs');
		programs.fields.add(new BoolField({ name: 'ask_heart_rate', required: false }));
		programs.fields.add(bpm('hr_target_min'));
		programs.fields.add(bpm('hr_target_max'));
		programs.fields.add(bpm('hr_alert'));
		app.save(programs);

		const alerts = app.findCollectionByNameOrId('alerts');
		alerts.fields.getByName('type').values = [...ALERT_TYPES_BEFORE, 'fc_elevee'];
		app.save(alerts);
	},
	(app) => {
		const alerts = app.findCollectionByNameOrId('alerts');
		for (const alert of app.findRecordsByFilter('alerts', 'type = "fc_elevee"', '', 0, 0)) {
			app.delete(alert);
		}
		alerts.fields.getByName('type').values = ALERT_TYPES_BEFORE;
		app.save(alerts);

		const programs = app.findCollectionByNameOrId('programs');
		for (const name of ['ask_heart_rate', 'hr_target_min', 'hr_target_max', 'hr_alert']) {
			programs.fields.removeByName(name);
		}
		app.save(programs);

		const sessions = app.findCollectionByNameOrId('sessions');
		sessions.fields.removeByName('heart_rate');
		app.save(sessions);
	}
);
