/// <reference path="../pb_data/types.d.ts" />
/**
 * Repères de dosage réservés aux kinés (tâche A1 du backlog, 17/12/2026).
 *
 * Avant : `dosage_reference` était un champ de `exercises`. Un patient qui lit un exercice de
 * son programme recevait donc ce champ par l'API, même si l'interface ne l'affichait pas
 * (PocketBase ne masque pas un champ selon le rôle : la règle d'accès vaut pour tout
 * l'enregistrement).
 *
 * Après : une collection à part, `exercise_dosages`, liée 1-1 à l'exercice (index unique) et
 * lisible / modifiable par les kinés SEULEMENT. Un patient ne peut ni la lister, ni la lire,
 * ni l'obtenir par `expand` depuis un exercice ou un programme (PocketBase applique la règle
 * de lecture de la collection étendue).
 *
 * - Les données existantes sont reprises, puis l'ancien champ est retiré de `exercises`.
 * - Suppression : réservée au superuser (comme les exercices) ; supprimer un exercice supprime
 *   son repère (cascadeDelete).
 * - Le repère reste une INFORMATION pour le kiné : jamais appliquée automatiquement.
 *
 * Règles vérifiées par web/tests/rules/rules.test.ts (« repères de dosage »).
 */

const IS_KINE = '@request.auth.role = "kine"';

/** Un champ relation ne peut pas être changé : soit absent, soit identique à la valeur actuelle. */
const unchanged = (field) =>
	`(@request.body.${field}:isset = false || @request.body.${field} = ${field})`;

/**
 * Exige une connexion devant chaque règle (même garde-fou que la migration initiale, recopié
 * ici car une migration ne peut pas importer une autre migration).
 */
const AUTH = '@request.auth.id != ""';
function requireAuth(collection) {
	for (const key of ['listRule', 'viewRule', 'createRule', 'updateRule', 'deleteRule']) {
		const rule = JSON.parse(JSON.stringify(collection[key] ?? null));
		if (rule === null || rule.startsWith(AUTH)) continue;
		collection[key] = rule === '' ? AUTH : `${AUTH} && (${rule})`;
	}
	return collection;
}

migrate(
	(app) => {
		const exercises = app.findCollectionByNameOrId('exercises');

		const dosages = new Collection({
			type: 'base',
			name: 'exercise_dosages',
			fields: [
				{
					name: 'exercise',
					type: 'relation',
					collectionId: exercises.id,
					maxSelect: 1,
					cascadeDelete: true,
					required: true
				},
				{ name: 'dosage_reference', type: 'text', max: 3000, required: false },
				{ name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
				{ name: 'updated', type: 'autodate', onCreate: true, onUpdate: true }
			],
			indexes: [
				'CREATE UNIQUE INDEX idx_exercise_dosages_exercise ON exercise_dosages (exercise)'
			],
			listRule: IS_KINE,
			viewRule: IS_KINE,
			createRule: IS_KINE,
			updateRule: `${IS_KINE} && ${unchanged('exercise')}`,
			deleteRule: null
		});
		app.save(requireAuth(dosages));

		// Reprise des repères existants (seulement les non vides).
		const existing = app.findRecordsByFilter('exercises', "dosage_reference != ''", '', 0, 0);
		for (const exercise of existing) {
			const record = new Record(dosages);
			record.set('exercise', exercise.id);
			record.set('dosage_reference', exercise.getString('dosage_reference'));
			app.save(record);
		}

		exercises.fields.removeByName('dosage_reference');
		app.save(exercises);
	},
	(app) => {
		// Retour arrière : le champ revient sur `exercises`, avec ses données.
		const exercises = app.findCollectionByNameOrId('exercises');
		exercises.fields.add(new TextField({ name: 'dosage_reference', max: 3000 }));
		app.save(exercises);

		const dosages = app.findCollectionByNameOrId('exercise_dosages');
		for (const dosage of app.findAllRecords(dosages)) {
			const exercise = app.findRecordById('exercises', dosage.getString('exercise'));
			exercise.set('dosage_reference', dosage.getString('dosage_reference'));
			app.save(exercise);
		}
		app.delete(dosages);
	}
);
