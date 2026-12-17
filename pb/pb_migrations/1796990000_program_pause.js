/// <reference path="../pb_data/types.d.ts" />
/**
 * Pause de programme datée, décidée par le kiné (tâche B10 du backlog, 17/12/2026).
 *
 * - `programs.pause_start` / `programs.pause_end` : premier et dernier jour de la pause
 *   (inclus), stockés comme les dates de début et de fin du programme (minuit UTC = un jour du
 *   calendrier). Les deux vides = pas de pause.
 * - `programs.pause_note` : mot du kiné affiché au patient (« reprise après la consultation »).
 *
 * Effets : pas d'alerte d'inactivité pendant la pause (le décompte repart du lendemain de la
 * fin) ; la série de régularité du patient est gelée sur les jours de pause. L'app ne pose
 * jamais de pause d'elle-même : seul le kiné du programme peut écrire ces champs (règle
 * `updateRule` existante de `programs`). Vérifié par web/tests/rules/rules.test.ts (« pause de
 * programme datée »).
 */

migrate(
	(app) => {
		const programs = app.findCollectionByNameOrId('programs');
		programs.fields.add(new DateField({ name: 'pause_start', required: false }));
		programs.fields.add(new DateField({ name: 'pause_end', required: false }));
		programs.fields.add(new TextField({ name: 'pause_note', max: 200, required: false }));
		app.save(programs);
	},
	(app) => {
		const programs = app.findCollectionByNameOrId('programs');
		programs.fields.removeByName('pause_start');
		programs.fields.removeByName('pause_end');
		programs.fields.removeByName('pause_note');
		app.save(programs);
	}
);
