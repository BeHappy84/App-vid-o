/// <reference path="../pb_data/types.d.ts" />
/**
 * « Pour qui » des programmes modèles (demande de Nathan du 20/12/2026) : champ JSON
 * `for_whom` = { profile, phase, entry: [], not_covered: [], refs: [] } (contenu dans
 * scripts/program-templates/for-whom.js, « à valider »). Les précautions restent dans
 * `red_flags`. Aucune règle d'accès ne change : les kinés lisent, personne n'écrit depuis l'app.
 * Le contenu arrive en ligne par la synchronisation du contenu de référence (C14).
 */
migrate(
	(app) => {
		const templates = app.findCollectionByNameOrId('program_templates');
		templates.fields.add(new JSONField({ name: 'for_whom', maxSize: 20000 }));
		app.save(templates);
	},
	(app) => {
		const templates = app.findCollectionByNameOrId('program_templates');
		templates.fields.removeByName('for_whom');
		app.save(templates);
	}
);
