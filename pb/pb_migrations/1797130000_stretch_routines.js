/// <reference path="../pb_data/types.d.ts" />
/**
 * Étirements et souplesse (tâche D17, demande de Nathan du 28/12/2026).
 *
 * 1. Programmes modèles : nouvelle catégorie `souplesse` (routines d'étirement par ZONE du
 *    corps, jamais par diagnostic). Mêmes règles d'accès qu'avant : kinés en lecture seule.
 *
 * 2. `patient_routines` : une routine que le KINÉ rend disponible à un de ses patients. C'est
 *    une copie (titre, exercices, dosage) faite par le kiné ; le patient la lit et la suit, il
 *    ne la modifie pas. Règle 3 : le patient ne voit pas de catalogue libre, seulement ce que
 *    son kiné lui a ouvert ; l'app ne propose rien d'elle-même (aucun hook ne crée de routine).
 *    - `patient` : le patient (supprimé avec lui) ;
 *    - `template` : le modèle d'origine (information ; vide si le modèle a disparu) ;
 *    - `title`, `note` (mot du kiné, 300 car.) ;
 *    - `items` : JSON [{ exercise: <id>, sets, reps, hold_seconds, rest_seconds,
 *      side ("les_deux" | "sans_objet"), note }] ;
 *    - `exercises` : relation multiple, écrite par le SERVEUR à partir de `items`
 *      (pb_hooks/patient_routines.pb.js) : elle ouvre au patient la lecture de ces fiches.
 *    Accès : le kiné du patient crée, modifie, retire ; le patient lit les siennes ; personne
 *    d'autre. Vérifié par web/tests/rules/patient-routines.test.ts.
 *
 * 3. `exercises` : un patient lit aussi les fiches des routines que son kiné lui a ouvertes
 *    (en plus des fiches validées et de celles de son programme).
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

const IS_KINE = '@request.auth.role = "kine"';
const MY_PATIENT = 'patient.kine = @request.auth.id';
const unchanged = (field) =>
	`(@request.body.${field}:isset = false || @request.body.${field} = ${field})`;

const ROUTINE_READ = 'patient_routines_via_exercises.patient.user ?= @request.auth.id';

const CATEGORIES = [
	'rachis',
	'membre_inferieur',
	'membre_superieur',
	'post_operatoire',
	'neurologie',
	'cardio_respiratoire',
	'geriatrie'
];

migrate(
	(app) => {
		// 1. Catégorie « souplesse ».
		const templates = app.findCollectionByNameOrId('program_templates');
		const category = templates.fields.getByName('category');
		category.values = [...CATEGORIES, 'souplesse'];
		app.save(templates);

		// 2. Routines des patients.
		const patients = app.findCollectionByNameOrId('patients');
		const exercises = app.findCollectionByNameOrId('exercises');
		const routines = new Collection({
			type: 'base',
			name: 'patient_routines',
			fields: [
				{
					name: 'patient',
					type: 'relation',
					collectionId: patients.id,
					maxSelect: 1,
					cascadeDelete: true,
					required: true
				},
				{
					name: 'template',
					type: 'relation',
					collectionId: templates.id,
					maxSelect: 1,
					cascadeDelete: false,
					required: false
				},
				{ name: 'title', type: 'text', max: 150, required: true },
				{ name: 'note', type: 'text', max: 300, required: false },
				{ name: 'items', type: 'json', maxSize: 20000, required: true },
				{
					name: 'exercises',
					type: 'relation',
					collectionId: exercises.id,
					maxSelect: 12,
					cascadeDelete: false,
					required: true
				},
				{ name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
				{ name: 'updated', type: 'autodate', onCreate: true, onUpdate: true }
			],
			indexes: ['CREATE INDEX idx_patient_routines_patient ON patient_routines (patient)'],
			listRule: `${MY_PATIENT} || patient.user = @request.auth.id`,
			viewRule: `${MY_PATIENT} || patient.user = @request.auth.id`,
			createRule: `${IS_KINE} && ${MY_PATIENT}`,
			updateRule: `${IS_KINE} && ${MY_PATIENT} && ${unchanged('patient')}`,
			deleteRule: `${IS_KINE} && ${MY_PATIENT}`
		});
		app.save(requireAuth(routines));

		// 3. Lecture des fiches des routines par le patient.
		const ex = app.findCollectionByNameOrId('exercises');
		for (const key of ['listRule', 'viewRule']) {
			const rule = ex[key];
			if (rule.includes(ROUTINE_READ)) continue;
			// La règle se termine par « …?= @request.auth.id) » (migration initiale) : on ajoute
			// la nouvelle possibilité dans la même parenthèse.
			if (!rule.endsWith(')')) throw new Error(`Règle inattendue sur exercises.${key} : ${rule}`);
			ex[key] = `${rule.slice(0, -1)} || ${ROUTINE_READ})`;
		}
		app.save(ex);
	},
	(app) => {
		const ex = app.findCollectionByNameOrId('exercises');
		for (const key of ['listRule', 'viewRule'])
			ex[key] = ex[key].replace(` || ${ROUTINE_READ}`, '');
		app.save(ex);
		app.delete(app.findCollectionByNameOrId('patient_routines'));
		const templates = app.findCollectionByNameOrId('program_templates');
		templates.fields.getByName('category').values = CATEGORIES;
		app.save(templates);
	}
);
