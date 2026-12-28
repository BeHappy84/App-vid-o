/// <reference path="../pb_data/types.d.ts" />
/**
 * Programmes modèles, lots 7 et 8 (tâche D19, 28/12/2026) : nouvelle catégorie `chronique`
 * (« Maladies chroniques : activité physique adaptée » : fibromyalgie, diabète de type 2,
 * après un cancer). Rangement seulement : les règles d'accès ne changent pas.
 */
const BEFORE = [
	'rachis',
	'membre_inferieur',
	'membre_superieur',
	'post_operatoire',
	'neurologie',
	'cardio_respiratoire',
	'geriatrie',
	'souplesse'
];

migrate(
	(app) => {
		const templates = app.findCollectionByNameOrId('program_templates');
		templates.fields.getByName('category').values = [...BEFORE, 'chronique'];
		app.save(templates);
	},
	(app) => {
		const templates = app.findCollectionByNameOrId('program_templates');
		templates.fields.getByName('category').values = BEFORE;
		app.save(templates);
	}
);
