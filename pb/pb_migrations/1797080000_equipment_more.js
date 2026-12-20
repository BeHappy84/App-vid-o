/// <reference path="../pb_data/types.d.ts" />
/**
 * Matériel des exercices : ajout de « velo » (vélo d'appartement) et « plan_incline » (planche
 * inclinée du squat déclive) pour les fiches de la tâche D3 (20/12/2026 : exercices qui
 * manquaient aux programmes modèles). Aucune règle d'accès ne change.
 */

const BEFORE = ['aucun', 'chaise', 'elastique', 'ballon', 'step', 'tapis', 'poids'];

migrate(
	(app) => {
		const exercises = app.findCollectionByNameOrId('exercises');
		const field = exercises.fields.getByName('equipment');
		field.values = [...BEFORE, 'velo', 'plan_incline'];
		field.maxSelect = BEFORE.length + 2;
		app.save(exercises);
	},
	(app) => {
		// Retour arrière : on retire ces valeurs des fiches avant de les retirer du champ.
		for (const value of ['velo', 'plan_incline']) {
			const records = app.findRecordsByFilter('exercises', `equipment ~ "${value}"`, '', 0, 0);
			for (const r of records) {
				r.set(
					'equipment',
					r.get('equipment').filter((/** @type {string} */ e) => e !== value)
				);
				app.save(r);
			}
		}
		const exercises = app.findCollectionByNameOrId('exercises');
		const field = exercises.fields.getByName('equipment');
		field.values = BEFORE;
		field.maxSelect = BEFORE.length;
		app.save(exercises);
	}
);
