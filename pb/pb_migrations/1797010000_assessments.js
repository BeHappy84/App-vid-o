/// <reference path="../pb_data/types.d.ts" />
/**
 * Mesures de suivi saisies par le kiné (tâche A8 du backlog, 17/12/2026) — tests fonctionnels
 * répétés : lever de chaise en 30 s, Timed Up and Go, test de marche de 6 minutes.
 *
 * - Le KINÉ saisit, corrige et supprime les mesures de SES patients (auteur = lui).
 * - Le PATIENT lit les siennes (progression visible, motivation), sans pouvoir rien changer.
 *   Décision du pilote : la valeur est montrée telle quelle, sans « normal / anormal » ; l'app
 *   n'interprète pas (règle 3).
 * - `day` = jour du test (« AAAA-MM-JJ »), pas un instant (même logique que daily_activities).
 * - `heart_rate` (FC en fin de test, saisie à la main) et `effort` (Borg CR10 en fin de test)
 *   sont facultatifs : utiles au réentraînement à l'effort (recommandations ATS 2002 pour le
 *   test de marche de 6 minutes). 0 = non mesuré.
 *
 * Règles vérifiées par web/tests/rules/ (« mesures de suivi (A8) »).
 */

const IS_KINE = '@request.auth.role = "kine"';
const MY_PATIENT = 'patient.kine = @request.auth.id';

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

migrate(
	(app) => {
		const patients = app.findCollectionByNameOrId('patients');
		const users = app.findCollectionByNameOrId('users');
		const READ = `patient.user = @request.auth.id || ${MY_PATIENT}`;

		const assessments = new Collection({
			type: 'base',
			name: 'assessments',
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
					name: 'kine',
					type: 'relation',
					collectionId: users.id,
					maxSelect: 1,
					cascadeDelete: false,
					required: true
				},
				{
					name: 'test',
					type: 'select',
					values: ['lever_chaise_30s', 'tug', 'marche_6min'],
					maxSelect: 1,
					required: true
				},
				{
					name: 'day',
					type: 'text',
					pattern: '^\\d{4}-\\d{2}-\\d{2}$',
					min: 10,
					max: 10,
					required: true
				},
				// Nombre de levers, secondes ou mètres selon le test (bornes fines dans l'app).
				{ name: 'value', type: 'number', min: 0, max: 2000, required: false },
				{ name: 'heart_rate', type: 'number', onlyInt: true, min: 0, max: 250, required: false },
				{ name: 'effort', type: 'number', onlyInt: true, min: 0, max: 10, required: false },
				{ name: 'note', type: 'text', max: 1000, required: false },
				{ name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
				{ name: 'updated', type: 'autodate', onCreate: true, onUpdate: true }
			],
			indexes: ['CREATE INDEX idx_assessments_patient ON assessments (patient, test, day)'],
			listRule: READ,
			viewRule: READ,
			createRule: `${IS_KINE} && ${MY_PATIENT} && kine = @request.auth.id`,
			updateRule: `${IS_KINE} && ${MY_PATIENT} && ${unchanged('patient')} && ${unchanged('kine')}`,
			deleteRule: `${IS_KINE} && ${MY_PATIENT}`
		});
		app.save(requireAuth(assessments));
	},
	(app) => {
		app.delete(app.findCollectionByNameOrId('assessments'));
	}
);
