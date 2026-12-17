/// <reference path="../pb_data/types.d.ts" />
/**
 * Effort perçu et durée de séance (tâche B5 du backlog, 17/12/2026) — réentraînement à l'effort.
 *
 * - `sessions.effort_rpe` : effort ressenti sur l'échelle CR10 de Borg (0 à 10), dans la version
 *   « séance » de Foster (session-RPE). Champ `select` ("0" … "10") et non `number` : en
 *   PocketBase un nombre vaut 0 par défaut, on ne saurait donc pas distinguer « effort 0 » de
 *   « pas renseigné » (séances enregistrées avant cette migration, ou envoyées hors ligne par
 *   une ancienne version de l'app). Vide = non renseigné.
 * - `sessions.duration_minutes` : durée de la séance en minutes (0 = non renseignée ; une
 *   séance de 0 minute n'a pas de sens).
 * - `programs.effort_threshold` : seuil d'effort FIXÉ PAR LE KINÉ (1 à 10). 0 = pas d'alerte
 *   d'effort (valeur par défaut : l'app n'invente pas de seuil).
 * - `alerts.type` gagne la valeur `effort_eleve`.
 *
 * Aucune règle d'accès ne change : ces champs suivent celles de leur collection (séance créée
 * par le patient et jamais modifiée ; programme modifié par son kiné seulement).
 * Vérifié par web/tests/rules/rules.test.ts (« effort perçu »).
 */

const EFFORT_VALUES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
const ALERT_TYPES_BEFORE = ['douleur_elevee', 'douleur_en_hausse', 'inactivite'];

migrate(
	(app) => {
		const sessions = app.findCollectionByNameOrId('sessions');
		sessions.fields.add(
			new SelectField({
				name: 'effort_rpe',
				values: EFFORT_VALUES,
				maxSelect: 1,
				required: false
			})
		);
		sessions.fields.add(
			new NumberField({
				name: 'duration_minutes',
				onlyInt: true,
				min: 0,
				max: 600,
				required: false
			})
		);
		app.save(sessions);

		const programs = app.findCollectionByNameOrId('programs');
		programs.fields.add(
			new NumberField({
				name: 'effort_threshold',
				onlyInt: true,
				min: 0,
				max: 10,
				required: false
			})
		);
		app.save(programs);

		const alerts = app.findCollectionByNameOrId('alerts');
		alerts.fields.getByName('type').values = [...ALERT_TYPES_BEFORE, 'effort_eleve'];
		app.save(alerts);
	},
	(app) => {
		// Retour arrière : les alertes d'effort disparaissent avec leur type.
		const alerts = app.findCollectionByNameOrId('alerts');
		for (const alert of app.findRecordsByFilter('alerts', 'type = "effort_eleve"', '', 0, 0)) {
			app.delete(alert);
		}
		alerts.fields.getByName('type').values = ALERT_TYPES_BEFORE;
		app.save(alerts);

		const programs = app.findCollectionByNameOrId('programs');
		programs.fields.removeByName('effort_threshold');
		app.save(programs);

		const sessions = app.findCollectionByNameOrId('sessions');
		sessions.fields.removeByName('effort_rpe');
		sessions.fields.removeByName('duration_minutes');
		app.save(sessions);
	}
);
