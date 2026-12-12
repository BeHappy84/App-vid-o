/// <reference path="../pb_data/types.d.ts" />
/**
 * Vue 3D de départ d'un exercice (axe d'amélioration n° 2, docs/PISTES_AMELIORATION.md).
 *
 * Le kiné choisit sous quel angle le lecteur s'ouvre (un exercice allongé se lit mieux de
 * profil, une élévation latérale de face). Vide = vue par défaut du lecteur (trois-quarts).
 * Le patient peut toujours changer de vue avec les boutons.
 *
 * Simple réglage d'affichage : les règles d'accès de la collection ne changent pas.
 */
migrate(
	(app) => {
		const exercises = app.findCollectionByNameOrId('exercises');
		exercises.fields.add(
			new SelectField({
				name: 'default_view',
				values: ['front', 'side', 'three_quarter'],
				maxSelect: 1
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
