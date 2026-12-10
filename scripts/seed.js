// @ts-check
/**
 * Données de démonstration FICTIVES pour KinéSuivi (cahier des charges, phase 1 et section 16).
 *
 * Usage (depuis la racine du dépôt, PocketBase lancé) :
 *   node --env-file-if-exists=.env scripts/seed.js
 *
 * Variables (fichier .env à la racine, voir .env.example) :
 *   PB_URL                  URL de PocketBase (défaut http://127.0.0.1:8090)
 *   PB_SUPERUSER_EMAIL      compte admin PocketBase
 *   PB_SUPERUSER_PASSWORD
 *   SEED_PASSWORD           mot de passe commun des comptes de démo (défaut : demo-kinesuivi)
 *
 * Relançable à volonté : chaque enregistrement a un identifiant fixe (préfixe « seed »), il est
 * créé s'il manque, mis à jour sinon. Tes propres données de test ne sont pas touchées.
 * Les dates (séances, programmes) sont recalculées par rapport à aujourd'hui à chaque lancement.
 *
 * Aucune dépendance : uniquement `fetch`, intégré à Node ≥ 18. Le script parle à l'API REST
 * en tant que superuser, ce qui contourne les règles d'accès (normal pour un seed).
 */

import { pathToFileURL } from 'node:url';

// ---------------------------------------------------------------------------
// Petit client REST
// ---------------------------------------------------------------------------

class PbError extends Error {
	/** @param {string} message @param {number} status @param {unknown} data */
	constructor(message, status, data) {
		super(message);
		this.status = status;
		this.data = data;
	}
}

/** @param {string} baseUrl */
function createClient(baseUrl) {
	const base = baseUrl.replace(/\/+$/, '');
	let token = '';

	/** @param {string} method @param {string} path @param {unknown} [body] */
	async function request(method, path, body) {
		const res = await fetch(base + path, {
			method,
			headers: {
				'content-type': 'application/json',
				...(token ? { authorization: token } : {})
			},
			body: body === undefined ? undefined : JSON.stringify(body)
		});
		const data = await res.json().catch(() => null);
		if (!res.ok) {
			throw new PbError(
				`${method} ${path} → ${res.status} ${JSON.stringify(data)}`,
				res.status,
				data
			);
		}
		return data;
	}

	return {
		/** Appel d'une route serveur (ex. contrôle d'inactivité). @param {string} path */
		post(path) {
			return request('POST', path, {});
		},

		/** @param {string} email @param {string} password */
		async loginSuperuser(email, password) {
			const data = await request('POST', '/api/collections/_superusers/auth-with-password', {
				identity: email,
				password
			});
			token = data.token;
		},

		/**
		 * Crée l'enregistrement s'il n'existe pas, sinon le met à jour.
		 * @param {string} collection @param {string} id @param {Record<string, unknown>} data
		 */
		async upsert(collection, id, data) {
			const path = `/api/collections/${collection}/records`;
			try {
				await request('GET', `${path}/${id}`);
			} catch (err) {
				if (err instanceof PbError && err.status === 404) {
					return request('POST', path, { id, ...data });
				}
				throw err;
			}
			return request('PATCH', `${path}/${id}`, data);
		}
	};
}

// ---------------------------------------------------------------------------
// Utilitaires de dates
// ---------------------------------------------------------------------------

/** Date au format PocketBase, `days` jours avant `now`, à l'heure donnée. */
function daysAgo(/** @type {Date} */ now, /** @type {number} */ days, hour = 18) {
	const d = new Date(now);
	d.setUTCDate(d.getUTCDate() - days);
	d.setUTCHours(hour, 0, 0, 0);
	return d.toISOString().replace('T', ' ');
}

/** Identifiant PocketBase fixe : 15 caractères [a-z0-9]. */
const sid = (/** @type {string} */ prefix, /** @type {number} */ n) =>
	(prefix + String(n).padStart(15 - prefix.length, '0')).slice(0, 15);

// ---------------------------------------------------------------------------
// Contenu de démo
// ---------------------------------------------------------------------------

const REVIEW_NOTE =
	'⚠️ Texte de démonstration rédigé automatiquement : à relire et valider par un kiné diplômé.';

/** Les 5 exercices de la section 16, statut « a_valider ». */
const EXERCISES = [
	{
		slug: 'pont-fessier',
		title: 'Pont fessier',
		body_areas: ['hanche', 'rachis_lombaire'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos sur un tapis, genoux fléchis, pieds à plat écartés de la largeur du bassin, bras le long du corps.',
		instructions:
			'<p>Serre les fessiers puis décolle doucement le bassin du sol jusqu’à former une ligne droite épaules–hanches–genoux.</p><p>Tiens la position 2 secondes, puis redescends lentement, vertèbre par vertèbre.</p>',
		breathing: 'Souffle en montant, inspire en redescendant.',
		common_errors:
			'Cambrer le bas du dos en haut du mouvement ; écarter les genoux ; pousser avec la nuque.',
		precautions:
			'Ne pas forcer en cas de douleur lombaire vive. Arrêter si une douleur apparaît et en parler à ton kiné.'
	},
	{
		slug: 'assis-debout-chaise',
		title: 'Assis-debout depuis une chaise',
		body_areas: ['genou', 'hanche'],
		type: 'renforcement',
		level: 1,
		equipment: ['chaise'],
		start_position:
			'Assis au bord d’une chaise stable (dossier contre un mur), pieds à plat légèrement en arrière des genoux.',
		instructions:
			'<p>Penche légèrement le buste en avant puis lève-toi en poussant dans les talons, sans t’aider des mains si possible.</p><p>Rassieds-toi lentement, en contrôlant la descente.</p>',
		breathing: 'Souffle en te levant, inspire en te rasseyant.',
		common_errors:
			'Genoux qui rentrent vers l’intérieur ; se laisser tomber sur la chaise ; prendre un élan avec les bras.',
		precautions:
			'Utilise une chaise qui ne glisse pas. En cas de vertige ou de déséquilibre, garde une main sur un appui stable.'
	},
	{
		slug: 'elevation-jambe-tendue',
		title: 'Élévation jambe tendue allongé',
		body_areas: ['genou'],
		type: 'renforcement',
		level: 1,
		equipment: ['tapis'],
		start_position:
			'Allongé sur le dos, la jambe à travailler tendue, l’autre genou plié pied à plat.',
		instructions:
			'<p>Contracte la cuisse de la jambe tendue (genou bien verrouillé), pointe du pied vers toi.</p><p>Lève la jambe jusqu’à la hauteur du genou opposé, tiens 2 secondes, puis redescends lentement.</p>',
		breathing: 'Souffle en levant la jambe, inspire en la reposant.',
		common_errors: 'Plier le genou pendant la montée ; monter trop vite ; creuser le dos.',
		precautions:
			'Après une chirurgie du genou, respecte les consignes de ton kiné sur l’amplitude. Arrête en cas de douleur.'
	},
	{
		slug: 'flexion-extension-genou-assis',
		title: 'Flexion-extension de genou assis',
		body_areas: ['genou'],
		type: 'mobilite',
		level: 1,
		equipment: ['chaise'],
		start_position: 'Assis sur une chaise, dos droit, pieds à plat au sol.',
		instructions:
			'<p>Tends lentement une jambe devant toi jusqu’à ce que le genou soit droit, tiens 2 secondes.</p><p>Replie ensuite le genou le plus loin possible sous la chaise, sans douleur, puis reviens.</p>',
		breathing: 'Respire calmement, sans bloquer ta respiration.',
		common_errors: 'Mouvement trop rapide ; se pencher en arrière pour tendre la jambe.',
		precautions:
			'Reste dans une amplitude confortable. Une légère tension est normale, une douleur vive ne l’est pas.'
	},
	{
		slug: 'rotation-externe-epaule-elastique',
		title: 'Rotation externe d’épaule à l’élastique',
		body_areas: ['epaule'],
		type: 'renforcement',
		level: 2,
		equipment: ['elastique'],
		start_position:
			'Debout, coude plié à 90° collé contre le corps (une petite serviette roulée sous le bras peut aider), l’élastique tenu dans la main.',
		instructions:
			'<p>Garde le coude collé au corps et fais pivoter l’avant-bras vers l’extérieur en étirant l’élastique.</p><p>Reviens lentement en contrôlant le retour de l’élastique.</p>',
		breathing: 'Souffle en tirant sur l’élastique, inspire au retour.',
		common_errors: 'Décoller le coude du corps ; hausser l’épaule ; lâcher l’élastique au retour.',
		precautions:
			'Vérifie que l’élastique est bien fixé et en bon état. Arrête en cas de douleur dans l’épaule.'
	}
].map((e) => ({
	...e,
	status: 'a_valider',
	validated_by: '',
	precautions: `${e.precautions}\n\n${REVIEW_NOTE}`
}));

/** Patients manifestement inventés. `user: null` = pas encore de compte (invitation en attente). */
const PATIENTS = [
	{
		n: 1,
		kine: 1,
		user: 1,
		first_name: 'Léo',
		last_name: 'Fictif',
		birth_year: 1958,
		reason: 'Rééducation genou après PTG (démo)'
	},
	{
		n: 2,
		kine: 1,
		user: 2,
		first_name: 'Rose',
		last_name: 'Imaginaire',
		birth_year: 1971,
		reason: 'Lombalgie commune (démo)'
	},
	{
		n: 3,
		kine: 2,
		user: 3,
		first_name: 'Hugo',
		last_name: 'Bidon',
		birth_year: 1990,
		reason: 'Tendinopathie de la coiffe des rotateurs (démo)'
	},
	{
		n: 4,
		kine: 2,
		user: null,
		first_name: 'Jade',
		last_name: 'Inventée',
		birth_year: 1985,
		reason: 'Entorse de cheville (démo)'
	}
];

/**
 * @typedef {{ sets: number, reps?: number, hold_seconds?: number, rest_seconds: number,
 *   side: string, load?: string, custom_instructions?: string }} ItemSettings
 * @typedef {{ patient: number, title: string, goal: string, sessions_per_week: number,
 *   items: Array<[number, ItemSettings]>, sessions: Array<[number, number, number]> }} ProgramSeed
 */

/**
 * Programmes : un par patient. `items` = [index de l'exercice (0-4), réglages].
 * `sessions` = jours écoulés depuis chaque séance, avec douleur avant/après.
 */
/** @type {ProgramSeed[]} */
const PROGRAMS = [
	{
		patient: 1,
		title: 'Genou droit — phase 2',
		goal: 'Retrouver la marche sans boiterie et monter les escaliers (démo).',
		sessions_per_week: 3,
		items: [
			[2, { sets: 3, reps: 10, rest_seconds: 45, side: 'droite' }],
			[3, { sets: 2, reps: 15, rest_seconds: 30, side: 'droite' }],
			[1, { sets: 3, reps: 8, rest_seconds: 60, side: 'les_deux' }]
		],
		sessions: [
			[13, 4, 3],
			[11, 4, 3],
			[9, 3, 3],
			[6, 3, 2],
			[4, 3, 2],
			[2, 2, 2]
		]
	},
	{
		patient: 2,
		title: 'Dos — renforcement progressif',
		goal: 'Reprendre le jardinage sans douleur (démo).',
		sessions_per_week: 3,
		items: [
			[0, { sets: 3, reps: 12, rest_seconds: 45, side: 'sans_objet' }],
			[1, { sets: 2, reps: 10, rest_seconds: 60, side: 'les_deux', load: '' }],
			[
				0,
				{
					sets: 2,
					hold_seconds: 20,
					rest_seconds: 30,
					side: 'sans_objet',
					custom_instructions: 'Variante en maintien : garde le bassin en haut.'
				}
			]
		],
		// Douleur après en hausse : utile pour tester les alertes de la phase 5.
		sessions: [
			[12, 3, 2],
			[8, 3, 3],
			[5, 3, 4],
			[3, 4, 5],
			[1, 4, 6]
		]
	},
	{
		patient: 3,
		title: 'Épaule gauche — coiffe',
		goal: 'Lever le bras sans douleur au-dessus de la tête (démo).',
		sessions_per_week: 4,
		items: [
			[
				4,
				{
					sets: 3,
					reps: 12,
					rest_seconds: 45,
					side: 'gauche',
					load: 'élastique jaune'
				}
			]
		],
		// Plus de séance depuis 9 jours : utile pour tester l'alerte d'inactivité.
		sessions: [
			[10, 2, 2],
			[9, 2, 1]
		]
	},
	{
		patient: 4,
		title: 'Cheville — proprioception',
		goal: 'Reprendre la course à pied (démo).',
		sessions_per_week: 5,
		items: [
			[1, { sets: 2, reps: 10, rest_seconds: 45, side: 'les_deux' }],
			[3, { sets: 2, reps: 12, rest_seconds: 30, side: 'les_deux' }]
		],
		sessions: []
	}
];

const KINES = [
	{ n: 1, name: 'Camille Exemple', email: 'camille.kine@exemple.test' },
	{ n: 2, name: 'Dominique Fictif', email: 'dominique.kine@exemple.test' }
];

// ---------------------------------------------------------------------------
// Seed
// ---------------------------------------------------------------------------

/**
 * @param {{ url: string, email: string, password: string, demoPassword?: string, now?: Date }} opts
 */
export async function seed({
	url,
	email,
	password,
	demoPassword = 'demo-kinesuivi',
	now = new Date()
}) {
	const pb = createClient(url);
	await pb.loginSuperuser(email, password);

	const ids = {
		kine: (/** @type {number} */ n) => sid('seedkine', n),
		patientUser: (/** @type {number} */ n) => sid('seedpatu', n),
		patient: (/** @type {number} */ n) => sid('seedpati', n),
		exercise: (/** @type {number} */ n) => sid('seedexer', n),
		program: (/** @type {number} */ n) => sid('seedprog', n),
		item: (/** @type {number} */ n) => sid('seeditem', n),
		session: (/** @type {number} */ n) => sid('seedsess', n),
		sessionItem: (/** @type {number} */ n) => sid('seedsitm', n)
	};
	const counts = {
		users: 0,
		patients: 0,
		exercises: 0,
		programs: 0,
		items: 0,
		sessions: 0
	};
	const account = {
		password: demoPassword,
		passwordConfirm: demoPassword,
		verified: true
	};

	// Kinés
	for (const k of KINES) {
		await pb.upsert('users', ids.kine(k.n), {
			...account,
			email: k.email,
			name: k.name,
			role: 'kine'
		});
		counts.users++;
	}

	// Comptes patients (seulement ceux qui ont déjà utilisé leur invitation)
	for (const p of PATIENTS) {
		if (p.user === null) continue;
		await pb.upsert('users', ids.patientUser(p.user), {
			...account,
			email: `${p.first_name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')}.patient@exemple.test`,
			// Identifiant de connexion sans e-mail (phase 4), ex. « leo ».
			username: p.first_name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''),
			name: `${p.first_name} ${p.last_name}`,
			role: 'patient'
		});
		counts.users++;
	}

	// Fiches patients
	for (const p of PATIENTS) {
		await pb.upsert('patients', ids.patient(p.n), {
			kine: ids.kine(p.kine),
			user: p.user === null ? '' : ids.patientUser(p.user),
			first_name: p.first_name,
			last_name: p.last_name,
			birth_year: p.birth_year,
			reason: p.reason
		});
		counts.patients++;
	}

	// Une note privée et une invitation en attente (patiente sans compte)
	await pb.upsert('patient_notes', sid('seednote', 1), {
		patient: ids.patient(1),
		kine: ids.kine(1),
		text: 'Note privée de démonstration : bonne motivation, à revoir dans 2 semaines.'
	});
	const expires = new Date(now);
	expires.setUTCDate(expires.getUTCDate() + 7);
	const jadeInvitation = await pb.upsert('invitations', sid('seedinvi', 1), {
		patient: ids.patient(4),
		expires_at: expires.toISOString().replace('T', ' '),
		used: false
	});

	// Exercices
	for (const [i, ex] of EXERCISES.entries()) {
		await pb.upsert('exercises', ids.exercise(i + 1), {
			...ex,
			author: ids.kine(1)
		});
		counts.exercises++;
	}
	// Variantes plus facile / plus difficile (choisies par le kiné, ici pour la démo)
	await pb.upsert('exercises', ids.exercise(4), { harder: ids.exercise(3) });
	await pb.upsert('exercises', ids.exercise(3), { easier: ids.exercise(4) });

	// Programmes, exercices du programme, séances passées
	let itemN = 0;
	let sessionN = 0;
	let sessionItemN = 0;
	for (const [pi, prog] of PROGRAMS.entries()) {
		const patient = PATIENTS.find((p) => p.n === prog.patient);
		if (!patient) throw new Error(`Patient ${prog.patient} introuvable`);
		const programId = ids.program(pi + 1);

		await pb.upsert('programs', programId, {
			patient: ids.patient(patient.n),
			kine: ids.kine(patient.kine),
			title: prog.title,
			goal: prog.goal,
			start_date: daysAgo(now, 21, 0),
			end_date: '',
			active: true,
			sessions_per_week: prog.sessions_per_week,
			pain_threshold: 6,
			auto_pause_on_pain: true,
			inactivity_days_alert: 4
		});
		counts.programs++;

		const itemIds = [];
		for (const [order, [exerciseIndex, settings]] of prog.items.entries()) {
			const id = ids.item(++itemN);
			itemIds.push(id);
			await pb.upsert('program_items', id, {
				program: programId,
				exercise: ids.exercise(exerciseIndex + 1),
				order,
				reps: 0,
				hold_seconds: 0,
				load: '',
				custom_instructions: '',
				...settings,
				status: 'actif',
				pause_reason: ''
			});
			counts.items++;
		}

		for (const [s, [days, painBefore, painAfter]] of prog.sessions.entries()) {
			const sessionId = ids.session(++sessionN);
			await pb.upsert('sessions', sessionId, {
				patient: ids.patient(patient.n),
				program: programId,
				performed_at: daysAgo(now, days),
				pain_before: painBefore,
				pain_after: painAfter,
				feeling: painAfter >= 5 ? 'difficile' : s % 3 === 0 ? 'facile' : 'adapte',
				comment: s === 0 ? 'Première séance à la maison (démo).' : ''
			});
			counts.sessions++;
			for (const [k, itemId] of itemIds.entries()) {
				// Un exercice sauté de temps en temps, pour une assiduité par exercice réaliste.
				const done = !(k === itemIds.length - 1 && s % 3 === 2);
				const settings = prog.items[k][1];
				await pb.upsert('session_items', ids.sessionItem(++sessionItemN), {
					session: sessionId,
					program_item: itemId,
					done,
					sets_done: done ? settings.sets : 0,
					pain: done ? painAfter : 0
				});
			}
		}
	}

	// Alertes d'inactivité tout de suite (sinon : chaque jour à 6 h ou au démarrage du serveur).
	// Celles de douleur sont créées par le serveur à l'enregistrement des séances.
	const inactivity = await pb.post('/api/kinesuivi/inactivity/check');

	return {
		counts,
		jadeInvitationCode: String(jadeInvitation.code ?? ''),
		inactivityAlerts: Number(inactivity?.created ?? 0)
	};
}

// ---------------------------------------------------------------------------
// Lancement en ligne de commande
// ---------------------------------------------------------------------------

async function main() {
	const url = process.env.PB_URL || 'http://127.0.0.1:8090';
	const email = process.env.PB_SUPERUSER_EMAIL;
	const password = process.env.PB_SUPERUSER_PASSWORD;
	if (!email || !password) {
		console.error(
			'PB_SUPERUSER_EMAIL et PB_SUPERUSER_PASSWORD manquants.\n' +
				'Copie .env.example en .env (à la racine du dépôt) et remplis-les avec ton compte admin PocketBase.'
		);
		process.exit(1);
	}
	const demoPassword = process.env.SEED_PASSWORD || 'demo-kinesuivi';

	try {
		const { counts, jadeInvitationCode, inactivityAlerts } = await seed({
			url,
			email,
			password,
			demoPassword
		});
		console.log(`Seed terminé sur ${url} :`, counts);
		if (inactivityAlerts > 0) console.log(`Nouvelles alertes d’inactivité : ${inactivityAlerts}`);
		console.log(`\nComptes de démo (mot de passe : ${demoPassword}) :`);
		for (const k of KINES) console.log(`  kiné    ${k.email}`);
		console.log('  patient identifiants leo, rose, hugo (ou leur e-mail …patient@exemple.test)');
		console.log(
			`  Jade Inventée n’a pas encore de compte : code d’invitation ${jadeInvitationCode}` +
				' (patiente de Dominique)'
		);
	} catch (err) {
		if (err instanceof TypeError && String(err.cause ?? '').includes('ECONNREFUSED')) {
			console.error(`PocketBase injoignable sur ${url}. Est-il lancé ?`);
		} else {
			console.error('Échec du seed :', err instanceof Error ? err.message : err);
		}
		process.exit(1);
	}
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
	await main();
}
