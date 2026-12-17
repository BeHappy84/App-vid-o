/// <reference path="../pb_data/types.d.ts" />
/**
 * Vue de départ de l'animation, choisie par le kiné (tâche A3 du backlog, 17/12/2026).
 *
 * `exercises.default_view` : `front` (face), `side` (profil) ou `three_quarter` (trois-quarts).
 * Vide = trois-quarts, la vue d'avant cette migration. L'app ne déduit rien : c'est le kiné
 * qui choisit, selon le plan du mouvement (une flexion de hanche se lit de profil, une
 * abduction de face). Les règles d'accès ne changent pas (celles de `exercises`).
 * Vérifié par web/tests/rules/rules.test.ts (« vue de départ de l'animation »).
 */

migrate(
	(app) => {
		const exercises = app.findCollectionByNameOrId('exercises');
		exercises.fields.add(
			new SelectField({
				name: 'default_view',
				values: ['front', 'side', 'three_quarter'],
				maxSelect: 1,
				required: false
			})
		);
		app.save(exercises);
	},
	(app) => {
		const exercises = app.findCollectionByNameOrId('exercises');
		exercises.fields.removeByName('default_view');
		app.save(exercises);
	}
);
