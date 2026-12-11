/// <reference path="../pb_data/types.d.ts" />
/**
 * Fiches d'exercices sourcées (nuit autonome du 10/12/2026, à valider par Nathan) :
 *
 * - `muscles` : muscles principalement sollicités (texte libre, affiché au patient aussi) ;
 * - `dosage_reference` : repères de dosage trouvés dans la littérature. INFORMATION pour le
 *   kiné uniquement (affichée dans la bibliothèque) : rien n'est jamais pré-rempli ni appliqué
 *   automatiquement dans un programme — c'est le kiné qui fixe séries/répétitions ;
 * - `sources` : une référence par ligne (auteurs, titre, revue, année, lien).
 *
 * Les règles d'accès de la collection ne changent pas (lecture : exercice validé, kiné, ou
 * patient dont le programme contient l'exercice ; écriture : kinés seulement).
 */
migrate(
	(app) => {
		const exercises = app.findCollectionByNameOrId('exercises');
		exercises.fields.add(new TextField({ name: 'muscles', max: 1000 }));
		exercises.fields.add(new TextField({ name: 'dosage_reference', max: 3000 }));
		exercises.fields.add(new TextField({ name: 'sources', max: 5000 }));
		app.save(exercises);
	},
	(app) => {
		const exercises = app.findCollectionByNameOrId('exercises');
		for (const name of ['muscles', 'dosage_reference', 'sources']) {
			exercises.fields.removeByName(name);
		}
		app.save(exercises);
	}
);
