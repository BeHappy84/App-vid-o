/// <reference path="../pb_data/types.d.ts" />
/**
 * Programmes modèles (demande de Nathan du 18/12/2026) : une bibliothèque de programmes types
 * pour les pathologies et plaintes les plus fréquentes en kiné, écrits à partir de
 * recommandations citées (`sources`) et marqués « à valider » jusqu'à la relecture de Nathan.
 *
 * Règle 3 (le kiné décide) : c'est le kiné qui ouvre la bibliothèque, choisit un modèle et le
 * copie dans le programme d'un patient, qu'il adapte avant d'enregistrer. L'app ne suggère
 * jamais un modèle à partir d'un diagnostic, ne crée rien d'elle-même et ne touche à aucun
 * programme existant : cette collection n'a AUCUN lien avec les patients ni les programmes, et
 * aucun hook.
 *
 * - `slug` : identifiant stable (le seed s'en sert) ;
 * - `condition`, `category`, `summary`, `goal` : ce que le kiné lit pour choisir ;
 * - `sessions_per_week`, `duration_weeks` : repères, recopiés dans le brouillon (modifiables) ;
 * - `items` : JSON, liste ordonnée { exercise: <slug>, sets, reps, hold_seconds, rest_seconds,
 *   side ("les_deux" | "sans_objet" | "a_choisir"), load, note, stages: [{ week, sets, … }] } ;
 *   les exercices sont désignés par leur slug (index unique de `exercises`) ;
 * - `red_flags` : drapeaux rouges et précautions à rappeler AU KINÉ (pas un message patient) ;
 * - `kine_notes` : progression, critères, ce que le modèle ne couvre pas ;
 * - `missing` : exercices utiles absents de la bibliothèque (dit plutôt qu'inventé) ;
 * - `sources` : une référence par ligne ; `status` : a_valider | valide.
 *
 * Accès : lecture par les kinés seulement ; aucune écriture depuis l'app (contenu préparé par
 * le seed, relu par Nathan dans l'admin). Vérifié par web/tests/rules/ (« program_templates »).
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

const text = (name, max, required = false) => ({ name, type: 'text', max, required });
const int = (name, min, max, required = false) => ({
	name,
	type: 'number',
	onlyInt: true,
	min,
	max,
	required
});

migrate(
	(app) => {
		const templates = new Collection({
			type: 'base',
			name: 'program_templates',
			fields: [
				{ ...text('slug', 80, true), pattern: '^[a-z0-9-]+$' },
				text('title', 150, true),
				text('condition', 200, true),
				{
					name: 'category',
					type: 'select',
					maxSelect: 1,
					required: true,
					values: [
						'rachis',
						'membre_inferieur',
						'membre_superieur',
						'post_operatoire',
						'neurologie',
						'cardio_respiratoire',
						'geriatrie'
					]
				},
				text('summary', 2000, true),
				text('goal', 1000),
				int('sessions_per_week', 1, 14, true),
				int('duration_weeks', 1, 52),
				{ name: 'items', type: 'json', maxSize: 50000, required: true },
				text('red_flags', 3000),
				text('kine_notes', 3000),
				text('missing', 1000),
				text('sources', 5000, true),
				{
					name: 'status',
					type: 'select',
					maxSelect: 1,
					required: true,
					values: ['a_valider', 'valide']
				},
				{ name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
				{ name: 'updated', type: 'autodate', onCreate: true, onUpdate: true }
			],
			indexes: ['CREATE UNIQUE INDEX idx_program_templates_slug ON program_templates (slug)'],
			listRule: IS_KINE,
			viewRule: IS_KINE,
			createRule: null,
			updateRule: null,
			deleteRule: null
		});
		app.save(requireAuth(templates));
	},
	(app) => {
		app.delete(app.findCollectionByNameOrId('program_templates'));
	}
);
