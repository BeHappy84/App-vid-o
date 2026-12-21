/// <reference path="../pb_data/types.d.ts" />
/**
 * Séance d'endurance fractionnée guidée (idée 8, 21/12/2026) : un exercice du programme peut
 * être « fractionné » (marche, vélo…) : `sets` = nombre d'intervalles, `rest_seconds` =
 * récupération entre deux intervalles, et :
 *
 * - `work_seconds` : durée d'un intervalle actif (0 = exercice ordinaire, pas de fractionné) ;
 * - `warmup_minutes` / `cooldown_minutes` : échauffement et retour au calme (0 = aucun).
 *
 * Valeurs écrites par le kiné, jamais calculées par l'app (règle 3) ; l'intensité visée reste
 * dans sa consigne. Aucune règle d'accès ne change (mêmes droits que les autres champs de
 * l'exercice du programme).
 */

const NEW_FIELDS = ['work_seconds', 'warmup_minutes', 'cooldown_minutes'];

migrate(
	(app) => {
		const items = app.findCollectionByNameOrId('program_items');
		items.fields.add(new NumberField({ name: 'work_seconds', onlyInt: true, min: 0, max: 3600 }));
		items.fields.add(new NumberField({ name: 'warmup_minutes', onlyInt: true, min: 0, max: 60 }));
		items.fields.add(new NumberField({ name: 'cooldown_minutes', onlyInt: true, min: 0, max: 60 }));
		app.save(items);
	},
	(app) => {
		const items = app.findCollectionByNameOrId('program_items');
		for (const name of NEW_FIELDS) items.fields.removeByName(name);
		app.save(items);
	}
);
