/// <reference path="../pb_data/types.d.ts" />
/**
 * Paliers d'un fractionné (idée 11, D15, 21/12/2026) : un palier de progression (B7) peut
 * changer les durées d'un exercice fractionné (D13) : `work_seconds` (durée active),
 * `warmup_minutes`, `cooldown_minutes`, en plus de `sets` (= intervalles) et `rest_seconds`
 * (= récupération) déjà là. Mêmes bornes que dans `program_items`. 0 = palier d'un exercice
 * ordinaire. Le palier reste préparé ET appliqué par le kiné (règle 3) ; aucune règle d'accès
 * ne change.
 */

const NEW_FIELDS = ['work_seconds', 'warmup_minutes', 'cooldown_minutes'];

migrate(
	(app) => {
		const stages = app.findCollectionByNameOrId('item_stages');
		stages.fields.add(new NumberField({ name: 'work_seconds', onlyInt: true, min: 0, max: 3600 }));
		stages.fields.add(new NumberField({ name: 'warmup_minutes', onlyInt: true, min: 0, max: 60 }));
		stages.fields.add(
			new NumberField({ name: 'cooldown_minutes', onlyInt: true, min: 0, max: 60 })
		);
		app.save(stages);
	},
	(app) => {
		const stages = app.findCollectionByNameOrId('item_stages');
		for (const name of NEW_FIELDS) stages.fields.removeByName(name);
		app.save(stages);
	}
);
