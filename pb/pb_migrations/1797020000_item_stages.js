/// <reference path="../pb_data/types.d.ts" />
/**
 * Paliers de progression planifiés par le kiné (tâche B7 du backlog, 18/12/2026).
 *
 * Le kiné prépare d'avance le dosage d'un exercice du programme à partir d'un jour donné
 * (« à partir du 5 janvier : 3 × 12, repos 45 s »). À ce jour-là, l'app le lui RAPPELLE
 * (tableau de bord, fiche patient) ; c'est lui qui l'applique d'un geste. Rien n'est jamais
 * appliqué automatiquement (règle 3 : l'app ne modifie pas un programme d'elle-même) : il
 * n'y a aucun hook sur cette collection, et `applied_at` n'est écrit que par le kiné.
 *
 * - `item` : l'exercice du programme concerné (supprimé avec lui).
 * - `due_day` : premier jour du palier (« AAAA-MM-JJ », jour du calendrier, comme
 *   daily_activities et assessments).
 * - dosage visé : mêmes champs et mêmes bornes que program_items (0 = non utilisé).
 * - `applied_at` : quand le kiné l'a appliqué (vide = pas encore) ; `previous` : le dosage
 *   remplacé (historique lisible : « 2 × 12 → 2 × 15 »).
 *
 * Accès : le kiné du programme seulement (le patient ne voit que le dosage en cours, comme
 * aujourd'hui : un plan futur affiché trop tôt pousserait à en faire plus). Vérifié par
 * web/tests/rules/coverage.test.ts (« item_stages »).
 */

const IS_KINE = '@request.auth.role = "kine"';
const MY_ITEM = 'item.program.kine = @request.auth.id';

const unchanged = (field) =>
	`(@request.body.${field}:isset = false || @request.body.${field} = ${field})`;

const AUTH = '@request.auth.id != ""';
function requireAuth(collection) {
	for (const key of ['listRule', 'viewRule', 'createRule', 'updateRule', 'deleteRule']) {
		const rule = JSON.parse(JSON.stringify(collection[key] ?? null));
		if (rule === null || rule.startsWith(AUTH)) continue;
		collection[key] = rule === '' ? AUTH : `${AUTH} && (${rule})`;
	}
	return collection;
}

const int = (name, min, max) => ({
	name,
	type: 'number',
	onlyInt: true,
	min,
	max,
	required: false
});

migrate(
	(app) => {
		const items = app.findCollectionByNameOrId('program_items');
		const stages = new Collection({
			type: 'base',
			name: 'item_stages',
			fields: [
				{
					name: 'item',
					type: 'relation',
					collectionId: items.id,
					maxSelect: 1,
					cascadeDelete: true,
					required: true
				},
				{
					name: 'due_day',
					type: 'text',
					pattern: '^\\d{4}-\\d{2}-\\d{2}$',
					min: 10,
					max: 10,
					required: true
				},
				{ ...int('sets', 1, 20), required: true },
				int('reps', 1, 200),
				int('hold_seconds', 1, 600),
				int('rest_seconds', 0, 600),
				{ name: 'load', type: 'text', max: 100, required: false },
				{ name: 'note', type: 'text', max: 300, required: false },
				{ name: 'applied_at', type: 'date', required: false },
				{ name: 'previous', type: 'json', maxSize: 2000, required: false },
				{ name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
				{ name: 'updated', type: 'autodate', onCreate: true, onUpdate: true }
			],
			indexes: ['CREATE INDEX idx_item_stages_item ON item_stages (item, due_day)'],
			listRule: MY_ITEM,
			viewRule: MY_ITEM,
			createRule: `${IS_KINE} && ${MY_ITEM}`,
			updateRule: `${IS_KINE} && ${MY_ITEM} && ${unchanged('item')}`,
			deleteRule: `${IS_KINE} && ${MY_ITEM}`
		});
		app.save(requireAuth(stages));
	},
	(app) => {
		app.delete(app.findCollectionByNameOrId('item_stages'));
	}
);
