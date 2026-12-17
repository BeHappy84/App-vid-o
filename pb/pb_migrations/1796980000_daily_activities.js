/// <reference path="../pb_data/types.d.ts" />
/**
 * Activité au quotidien (tâche B6 du backlog, 17/12/2026) — réentraînement à l'effort.
 *
 * - `daily_activities` : minutes d'activité notées par le patient, une ligne par jour et par
 *   type d'activité (marche, vélo, autre). C'est un carnet tenu par le patient : il crée,
 *   corrige et supprime SES lignes ; son kiné les lit, sans pouvoir les modifier.
 *   `day` = jour du calendrier du patient (« AAAA-MM-JJ »), pas un instant : on ne veut pas
 *   qu'une marche faite le soir change de jour selon le fuseau. Le hook
 *   pb_hooks/daily_activities.pb.js refuse les jours futurs et ceux de plus de 30 jours.
 * - `programs.activity_goal_minutes` : objectif hebdomadaire FIXÉ PAR LE KINÉ (0 = pas
 *   d'objectif). L'app l'affiche sans jugement (« 75 min sur 150 ») et n'alerte jamais dessus.
 *
 * Règles vérifiées par web/tests/rules/ (« activité au quotidien »).
 */

const IS_PATIENT = '@request.auth.role = "patient"';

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
		const OWN = 'patient.user = @request.auth.id';

		const activities = new Collection({
			type: 'base',
			name: 'daily_activities',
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
					name: 'day',
					type: 'text',
					pattern: '^\\d{4}-\\d{2}-\\d{2}$',
					min: 10,
					max: 10,
					required: true
				},
				{
					name: 'kind',
					type: 'select',
					values: ['marche', 'velo', 'autre'],
					maxSelect: 1,
					required: true
				},
				{
					name: 'minutes',
					type: 'number',
					onlyInt: true,
					min: 1,
					max: 600,
					required: true
				},
				{ name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
				{ name: 'updated', type: 'autodate', onCreate: true, onUpdate: true }
			],
			indexes: [
				'CREATE UNIQUE INDEX idx_daily_activities_unique ON daily_activities (patient, day, kind)'
			],
			listRule: `${OWN} || patient.kine = @request.auth.id`,
			viewRule: `${OWN} || patient.kine = @request.auth.id`,
			createRule: `${IS_PATIENT} && ${OWN}`,
			updateRule: `${OWN} && ${unchanged('patient')} && ${unchanged('day')} && ${unchanged('kind')}`,
			deleteRule: OWN
		});
		app.save(requireAuth(activities));

		const programs = app.findCollectionByNameOrId('programs');
		programs.fields.add(
			new NumberField({
				name: 'activity_goal_minutes',
				onlyInt: true,
				min: 0,
				max: 3000,
				required: false
			})
		);
		app.save(programs);
	},
	(app) => {
		const programs = app.findCollectionByNameOrId('programs');
		programs.fields.removeByName('activity_goal_minutes');
		app.save(programs);
		app.delete(app.findCollectionByNameOrId('daily_activities'));
	}
);
