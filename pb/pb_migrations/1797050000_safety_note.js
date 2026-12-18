/// <reference path="../pb_data/types.d.ts" />
/**
 * Consigne de sécurité du kiné (tâche A14 du backlog, 18/12/2026).
 *
 * - `programs.safety_note` : texte ÉCRIT PAR LE KINÉ (300 caractères au plus), montré au
 *   patient au début et à la fin de chaque séance (« Arrête et appelle-moi si… »). L'app ne
 *   propose aucun texte : c'est la consigne du kiné, pour CE patient (règle 3).
 *
 * Aucune règle d'accès ne change : le patient lit son programme, seul son kiné le modifie.
 * Testé par web/tests/rules/rules.test.ts (« consigne de sécurité »).
 */
migrate(
	(app) => {
		const programs = app.findCollectionByNameOrId('programs');
		programs.fields.add(new TextField({ name: 'safety_note', max: 300, required: false }));
		app.save(programs);
	},
	(app) => {
		const programs = app.findCollectionByNameOrId('programs');
		programs.fields.removeByName('safety_note');
		app.save(programs);
	}
);
