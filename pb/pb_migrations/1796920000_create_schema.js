/// <reference path="../pb_data/types.d.ts" />
/**
 * Migration initiale : toutes les collections du cahier des charges (section 6)
 * avec leurs règles d'accès.
 *
 * Rappels sur la syntaxe des règles PocketBase :
 * - `null`  → action réservée au superuser (admin), même pas visible des autres ;
 * - `""`    → action ouverte à TOUT LE MONDE, y compris sans connexion (jamais utilisé ici) ;
 * - sinon un filtre : `@request.auth.*` = l'utilisateur connecté, `@request.body.*` = les
 *   données envoyées, les autres noms = les champs de l'enregistrement concerné
 *   (en création : l'enregistrement tel qu'il serait créé).
 * - `a.b.c` suit les relations ; `?=` signifie « au moins un correspond » (relations multiples
 *   ou relations inverses) ; `collection_via_champ` = relation inverse (qui pointe vers moi).
 * - Le superuser contourne toutes les règles (c'est le cas du seed et des hooks serveur).
 *
 * Toutes ces règles sont vérifiées par web/tests/rules/rules.test.ts.
 */

// ---------- Règles réutilisées ----------

const IS_KINE = '@request.auth.role = "kine"';
const IS_PATIENT = '@request.auth.role = "patient"';

/** Un champ ne peut pas être envoyé dans la requête (protégé contre la modification). */
const notSent = (...fields) => fields.map((f) => `@request.body.${f}:isset = false`).join(' && ');

/** Un champ relation ne peut pas être changé : soit absent, soit identique à la valeur actuelle. */
const unchanged = (field) =>
	`(@request.body.${field}:isset = false || @request.body.${field} = ${field})`;

/**
 * Exige une connexion devant CHAQUE règle (sauf `null`).
 *
 * Indispensable : pour un visiteur non connecté, `@request.auth.id` vaut "" ; une règle comme
 * `user = @request.auth.id` serait donc VRAIE pour toute fiche dont le champ `user` est vide
 * (patient pas encore inscrit). Faille trouvée par les tests de règles, d'où ce garde-fou global.
 */
const AUTH = '@request.auth.id != ""';
function requireAuth(collection) {
	for (const key of ['listRule', 'viewRule', 'createRule', 'updateRule', 'deleteRule']) {
		// Les règles arrivent du Go sous forme de pointeur (objet) : JSON les ramène à une
		// vraie chaîne JS, ou à null si la règle est absente.
		const rule = JSON.parse(JSON.stringify(collection[key] ?? null));
		if (rule === null || rule.startsWith(AUTH)) continue;
		// "" = ouvert à tous → devient « toute personne connectée ».
		collection[key] = rule === '' ? AUTH : `${AUTH} && (${rule})`;
	}
	return collection;
}

// ---------- Définitions de champs réutilisées ----------

/** Les nouvelles collections n'ont pas de date automatique : on les ajoute explicitement. */
const timestamps = () => [
	{ name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
	{ name: 'updated', type: 'autodate', onCreate: true, onUpdate: true }
];

const relation = (name, collectionId, opts = {}) => ({
	name,
	type: 'relation',
	collectionId,
	maxSelect: 1,
	cascadeDelete: false,
	required: false,
	...opts
});

const intRange = (name, min, max, opts = {}) => ({
	name,
	type: 'number',
	onlyInt: true,
	min,
	max,
	// Attention : en PocketBase, `required` refuse 0. Les champs où 0 est une vraie valeur
	// (douleur 0/10, repos 0 s) ne sont donc jamais `required`.
	required: false,
	...opts
});

const text = (name, max, opts = {}) => ({
	name,
	type: 'text',
	max,
	required: false,
	...opts
});

const select = (name, values, opts = {}) => ({
	name,
	type: 'select',
	values,
	maxSelect: 1,
	required: false,
	...opts
});

// ---------- Migration ----------

migrate(
	(app) => {
		const users = app.findCollectionByNameOrId('users');

		// --- users : rôle obligatoire, nom obligatoire ---
		const nameField = users.fields.getByName('name');
		nameField.required = true;
		nameField.max = 100;
		users.fields.add(
			new SelectField({
				name: 'role',
				values: ['kine', 'patient'],
				maxSelect: 1,
				required: true
			})
		);
		app.save(requireAuth(users));

		// --- patients ---
		const patients = new Collection({
			type: 'base',
			name: 'patients',
			fields: [
				relation('kine', users.id, { required: true }),
				relation('user', users.id),
				text('first_name', 100, { required: true }),
				text('last_name', 100, { required: true }),
				intRange('birth_year', 1900, 2100),
				text('reason', 300),
				...timestamps()
			],
			indexes: [
				'CREATE INDEX idx_patients_kine ON patients (kine)',
				// Un compte utilisateur ne peut être lié qu'à une seule fiche patient.
				"CREATE UNIQUE INDEX idx_patients_user ON patients (user) WHERE user != ''"
			],
			listRule: 'kine = @request.auth.id || user = @request.auth.id',
			viewRule: 'kine = @request.auth.id || user = @request.auth.id',
			// Le kiné ne crée que pour lui-même ; le lien vers un compte patient (`user`) ne se fait
			// que par le code d'invitation (route serveur), jamais à la main.
			createRule: `${IS_KINE} && kine = @request.auth.id && ${notSent('user')}`,
			updateRule: `kine = @request.auth.id && ${unchanged('kine')} && ${notSent('user')}`,
			deleteRule: 'kine = @request.auth.id'
		});
		app.save(requireAuth(patients));

		// --- patient_notes : notes privées du kiné ---
		const ownNoteRule = 'kine = @request.auth.id && patient.kine = @request.auth.id';
		const patientNotes = new Collection({
			type: 'base',
			name: 'patient_notes',
			fields: [
				relation('patient', patients.id, {
					required: true,
					cascadeDelete: true
				}),
				relation('kine', users.id, { required: true }),
				text('text', 10000, { required: true }),
				...timestamps()
			],
			indexes: ['CREATE INDEX idx_patient_notes_patient ON patient_notes (patient)'],
			listRule: ownNoteRule,
			viewRule: ownNoteRule,
			createRule: `${IS_KINE} && ${ownNoteRule}`,
			updateRule: `${ownNoteRule} && ${unchanged('patient')} && ${unchanged('kine')}`,
			deleteRule: ownNoteRule
		});
		app.save(requireAuth(patientNotes));

		// --- invitations ---
		// Le code est généré par le serveur : 8 caractères sans ambiguïté (pas de 0/O, 1/I/L).
		const ownInvitationRule = 'patient.kine = @request.auth.id';
		const invitations = new Collection({
			type: 'base',
			name: 'invitations',
			fields: [
				relation('patient', patients.id, {
					required: true,
					cascadeDelete: true
				}),
				text('code', 8, {
					min: 8,
					pattern: '^[A-HJKMNP-Z2-9]{8}$',
					autogeneratePattern: '[A-HJKMNP-Z2-9]{8}',
					required: true
				}),
				{ name: 'expires_at', type: 'date', required: true },
				{ name: 'used', type: 'bool', required: false },
				...timestamps()
			],
			indexes: ['CREATE UNIQUE INDEX idx_invitations_code ON invitations (code)'],
			listRule: ownInvitationRule,
			viewRule: ownInvitationRule,
			createRule: `${IS_KINE} && ${ownInvitationRule} && ${notSent('code', 'used')}`,
			// Pas de modification : pour changer, on supprime et on recrée.
			updateRule: null,
			deleteRule: ownInvitationRule
		});
		app.save(requireAuth(invitations));

		// --- exercises : bibliothèque commune ---
		const exercises = new Collection({
			type: 'base',
			name: 'exercises',
			fields: [
				text('slug', 80, {
					required: true,
					pattern: '^[a-z0-9]+(-[a-z0-9]+)*$'
				}),
				text('title', 150, { required: true }),
				{
					name: 'body_areas',
					type: 'select',
					maxSelect: 9,
					required: true,
					values: [
						'cheville',
						'genou',
						'hanche',
						'rachis_lombaire',
						'rachis_cervical',
						'epaule',
						'coude',
						'poignet_main',
						'global'
					]
				},
				select(
					'type',
					['mobilite', 'renforcement', 'etirement', 'proprioception', 'cardio', 'respiratoire'],
					{ required: true }
				),
				intRange('level', 1, 3, { required: true }),
				text('start_position', 2000),
				{
					name: 'instructions',
					type: 'editor',
					maxSize: 50000,
					convertURLs: false
				},
				text('breathing', 1000),
				text('common_errors', 2000),
				text('precautions', 2000),
				{
					name: 'equipment',
					type: 'select',
					maxSelect: 7,
					values: ['aucun', 'chaise', 'elastique', 'ballon', 'step', 'tapis', 'poids']
				},
				{
					name: 'animation',
					type: 'file',
					maxSelect: 1,
					maxSize: 3 * 1024 * 1024,
					mimeTypes: ['model/gltf-binary']
				},
				{
					name: 'thumbnail',
					type: 'file',
					maxSelect: 1,
					maxSize: 1024 * 1024,
					mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
					thumbs: ['200x200', '400x0']
				},
				select('status', ['brouillon', 'a_valider', 'valide'], {
					required: true
				}),
				text('validated_by', 150),
				relation('author', users.id),
				...timestamps()
			],
			indexes: ['CREATE UNIQUE INDEX idx_exercises_slug ON exercises (slug)']
			// Règles posées plus bas : elles dépendent de program_items (relation inverse).
		});
		app.save(requireAuth(exercises));

		// Variantes plus facile / plus difficile : relations vers la collection elle-même,
		// ajoutées une fois que la collection existe (il faut son identifiant).
		exercises.fields.add(new RelationField(relation('easier', exercises.id)));
		exercises.fields.add(new RelationField(relation('harder', exercises.id)));
		app.save(requireAuth(exercises));

		// --- programs ---
		const programs = new Collection({
			type: 'base',
			name: 'programs',
			fields: [
				relation('patient', patients.id, {
					required: true,
					cascadeDelete: true
				}),
				relation('kine', users.id, { required: true }),
				text('title', 150, { required: true }),
				text('goal', 1000),
				{ name: 'start_date', type: 'date', required: true },
				{ name: 'end_date', type: 'date', required: false },
				{ name: 'active', type: 'bool', required: false },
				intRange('sessions_per_week', 1, 14, { required: true }),
				intRange('pain_threshold', 0, 10),
				{ name: 'auto_pause_on_pain', type: 'bool', required: false },
				intRange('inactivity_days_alert', 1, 60),
				...timestamps()
			],
			indexes: [
				'CREATE INDEX idx_programs_patient ON programs (patient)',
				// Un seul programme actif par patient, garanti par la base elle-même.
				'CREATE UNIQUE INDEX idx_programs_one_active ON programs (patient) WHERE active = TRUE'
			],
			listRule: 'kine = @request.auth.id || patient.user = @request.auth.id',
			viewRule: 'kine = @request.auth.id || patient.user = @request.auth.id',
			createRule: `${IS_KINE} && kine = @request.auth.id && patient.kine = @request.auth.id`,
			updateRule: `kine = @request.auth.id && ${unchanged('kine')} && ${unchanged('patient')}`,
			deleteRule: 'kine = @request.auth.id'
		});
		app.save(requireAuth(programs));

		// --- program_items ---
		const programItems = new Collection({
			type: 'base',
			name: 'program_items',
			fields: [
				relation('program', programs.id, {
					required: true,
					cascadeDelete: true
				}),
				relation('exercise', exercises.id, { required: true }),
				intRange('order', 0, 1000),
				intRange('sets', 1, 20, { required: true }),
				intRange('reps', 1, 200),
				intRange('hold_seconds', 1, 600),
				intRange('rest_seconds', 0, 600),
				select('side', ['gauche', 'droite', 'les_deux', 'sans_objet'], {
					required: true
				}),
				text('load', 100),
				text('custom_instructions', 2000),
				select('status', ['actif', 'en_pause', 'arrete'], { required: true }),
				text('pause_reason', 300),
				...timestamps()
			],
			indexes: ['CREATE INDEX idx_program_items_program ON program_items (program)'],
			listRule: 'program.kine = @request.auth.id || program.patient.user = @request.auth.id',
			viewRule: 'program.kine = @request.auth.id || program.patient.user = @request.auth.id',
			createRule: `${IS_KINE} && program.kine = @request.auth.id`,
			updateRule: `program.kine = @request.auth.id && ${unchanged('program')}`,
			deleteRule: 'program.kine = @request.auth.id'
		});
		app.save(requireAuth(programItems));

		// Exercices : tout utilisateur connecté lit les exercices validés ; un patient lit aussi
		// ceux de SON programme (choisis par son kiné, même s'ils ne sont pas encore validés) ;
		// les kinés lisent tout, créent et modifient. Suppression : admin seulement (un exercice
		// peut être utilisé dans des programmes).
		const exerciseReadRule =
			'@request.auth.id != "" && (status = "valide" || @request.auth.role = "kine" || ' +
			'program_items_via_exercise.program.patient.user ?= @request.auth.id)';
		exercises.listRule = exerciseReadRule;
		exercises.viewRule = exerciseReadRule;
		exercises.createRule = `${IS_KINE} && author = @request.auth.id`;
		exercises.updateRule = `${IS_KINE} && ${unchanged('author')}`;
		exercises.deleteRule = null;
		app.save(requireAuth(exercises));

		// --- sessions : une séance réalisée ---
		// Créée par le patient, pour lui-même, sur son programme actif. Jamais modifiée ensuite.
		// L'intervalle « 24 h » des session_items s'appuie sur `created` (date réelle d'écriture).
		const sessions = new Collection({
			type: 'base',
			name: 'sessions',
			fields: [
				relation('patient', patients.id, {
					required: true,
					cascadeDelete: true
				}),
				relation('program', programs.id, {
					required: true,
					cascadeDelete: true
				}),
				// Date de la séance. Fixée par le serveur à « maintenant » pour tout le monde sauf
				// l'admin (pb_hooks/data_integrity.pb.js) : un patient ne peut pas antidater une
				// séance, mais le seed peut créer un historique. (`created` est toujours forcé par
				// PocketBase à l'instant de l'enregistrement, même pour l'admin.)
				{ name: 'performed_at', type: 'date', required: true },
				intRange('pain_before', 0, 10),
				intRange('pain_after', 0, 10),
				select('feeling', ['facile', 'adapte', 'difficile']),
				text('comment', 2000),
				...timestamps()
			],
			indexes: [
				'CREATE INDEX idx_sessions_patient_performed ON sessions (patient, performed_at)',
				'CREATE INDEX idx_sessions_program ON sessions (program)'
			],
			listRule: 'patient.user = @request.auth.id || patient.kine = @request.auth.id',
			viewRule: 'patient.user = @request.auth.id || patient.kine = @request.auth.id',
			createRule:
				`${IS_PATIENT} && patient.user = @request.auth.id && ` +
				'program.patient = patient && program.active = true',
			updateRule: null,
			deleteRule: null
		});
		app.save(requireAuth(sessions));

		// --- session_items ---
		// Ajoutés par le patient juste après sa séance (moins de 24 h), pour un exercice de ce
		// programme. Jamais modifiés ensuite.
		const sessionItems = new Collection({
			type: 'base',
			name: 'session_items',
			fields: [
				relation('session', sessions.id, {
					required: true,
					cascadeDelete: true
				}),
				relation('program_item', programItems.id, {
					required: true,
					cascadeDelete: true
				}),
				{ name: 'done', type: 'bool', required: false },
				intRange('sets_done', 0, 20),
				intRange('pain', 0, 10),
				...timestamps()
			],
			indexes: [
				'CREATE INDEX idx_session_items_session ON session_items (session)',
				'CREATE UNIQUE INDEX idx_session_items_unique ON session_items (session, program_item)'
			],
			listRule:
				'session.patient.user = @request.auth.id || session.patient.kine = @request.auth.id',
			viewRule:
				'session.patient.user = @request.auth.id || session.patient.kine = @request.auth.id',
			createRule:
				`${IS_PATIENT} && session.patient.user = @request.auth.id && ` +
				'program_item.program = session.program && session.created > @yesterday',
			updateRule: null,
			deleteRule: null
		});
		app.save(requireAuth(sessionItems));

		// --- alerts : créées UNIQUEMENT par les hooks serveur (createRule = null) ---
		const alerts = new Collection({
			type: 'base',
			name: 'alerts',
			fields: [
				relation('patient', patients.id, {
					required: true,
					cascadeDelete: true
				}),
				relation('kine', users.id, { required: true }),
				relation('program_item', programItems.id, { cascadeDelete: true }),
				select('type', ['douleur_elevee', 'douleur_en_hausse', 'inactivite'], {
					required: true
				}),
				text('message', 500, { required: true }),
				{ name: 'read', type: 'bool', required: false },
				...timestamps()
			],
			indexes: ['CREATE INDEX idx_alerts_kine_read ON alerts (kine, read)'],
			listRule: 'kine = @request.auth.id',
			viewRule: 'kine = @request.auth.id',
			createRule: null,
			// Le kiné ne peut changer QUE le champ `read`.
			updateRule:
				'kine = @request.auth.id && ' +
				notSent('patient', 'kine', 'program_item', 'type', 'message'),
			deleteRule: null
		});
		app.save(requireAuth(alerts));

		// --- users : règles (posées en dernier, elles utilisent la relation inverse patients) ---
		// Chacun voit son compte ; un patient voit le compte de son kiné ; un kiné voit les
		// comptes de ses patients. Aucune inscription publique : les kinés sont créés par
		// l'admin, les patients via leur code d'invitation (route serveur).
		users.listRule =
			'id = @request.auth.id || patients_via_kine.user ?= @request.auth.id || ' +
			'patients_via_user.kine ?= @request.auth.id';
		users.viewRule = users.listRule;
		users.createRule = null;
		users.updateRule = `id = @request.auth.id && ${notSent('role')}`;
		users.deleteRule = null;
		users.manageRule = null;
		app.save(requireAuth(users));
	},
	(app) => {
		// Retour arrière : suppression dans l'ordre inverse des dépendances.
		for (const name of [
			'alerts',
			'session_items',
			'sessions',
			'program_items',
			'programs',
			'exercises',
			'invitations',
			'patient_notes',
			'patients'
		]) {
			app.delete(app.findCollectionByNameOrId(name));
		}

		const users = app.findCollectionByNameOrId('users');
		users.fields.removeByName('role');
		users.listRule = 'id = @request.auth.id';
		users.viewRule = 'id = @request.auth.id';
		users.createRule = '';
		users.updateRule = 'id = @request.auth.id';
		users.deleteRule = 'id = @request.auth.id';
		app.save(users);
	}
);
