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

import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { animationFile, thumbnailFile } from './exercise-assets.js';
import { EXERCISE_LIBRARY, EXERCISE_LINKS } from './exercise-library.js';
import { PROGRAM_TEMPLATES } from './program-templates/index.js';
import { REFERENCE_EXERCISES, sid } from './reference-content.js';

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

	/**
	 * fetch avec nouvelle tentative si le serveur limite le débit (429) : en production
	 * (`production.pb.js`), les limites de PocketBase sont actives et le seed enchaîne
	 * beaucoup de requêtes (fiches, animations, vignettes).
	 * @param {string} url @param {() => RequestInit} init
	 */
	async function fetchWithRetry(url, init) {
		for (let attempt = 0; ; attempt++) {
			const res = await fetch(url, init());
			if (res.status !== 429 || attempt >= 5) return res;
			await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** attempt));
		}
	}

	/** @param {string} method @param {string} path @param {unknown} [body] */
	async function request(method, path, body) {
		const res = await fetchWithRetry(base + path, () => ({
			method,
			headers: {
				'content-type': 'application/json',
				...(token ? { authorization: token } : {})
			},
			body: body === undefined ? undefined : JSON.stringify(body)
		}));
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
		/**
		 * Envoie (ou remplace) le fichier d'un champ « file » en multipart.
		 * @param {string} collection @param {string} id @param {string} field
		 * @param {string} filename @param {Uint8Array<ArrayBuffer>} bytes @param {string} type
		 */
		async uploadFile(collection, id, field, filename, bytes, type) {
			const res = await fetchWithRetry(
				`${base}/api/collections/${collection}/records/${id}`,
				() => {
					// Corps reconstruit à chaque tentative (un FormData déjà envoyé n'est pas réutilisé).
					const form = new FormData();
					form.append(field, new Blob([bytes], { type }), filename);
					/** @type {Record<string, string>} */
					const headers = token ? { authorization: token } : {};
					return { method: 'PATCH', headers, body: form };
				}
			);
			if (!res.ok) {
				const data = await res.json().catch(() => null);
				throw new PbError(
					`upload ${filename} → ${res.status} ${JSON.stringify(data)}`,
					res.status,
					data
				);
			}
		},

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
		 * Tous les enregistrements d'une collection (quelques champs seulement).
		 * @param {string} collection @param {string} fields
		 * @returns {Promise<Array<Record<string, string>>>}
		 */
		async list(collection, fields) {
			/** @type {Array<Record<string, string>>} */
			const all = [];
			for (let page = 1; ; page++) {
				const data = await request(
					'GET',
					`/api/collections/${collection}/records?page=${page}&perPage=500&skipTotal=1&fields=${fields}`
				);
				all.push(...data.items);
				if (data.items.length < 500) return all;
			}
		},

		/** @param {string} collection @param {string} id */
		remove(collection, id) {
			return request('DELETE', `/api/collections/${collection}/records/${id}`);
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

/**
 * Date au format PocketBase, `days` jours avant `now`, à l'heure donnée (UTC). L'heure est
 * plafonnée à l'heure actuelle : la date obtenue est toujours au moins `days` jours entiers
 * avant `now` (sinon, le matin, « il y a 9 jours à 18 h » ne fait que 8 jours révolus et
 * l'alerte d'inactivité de démo change selon l'heure du seed).
 */
function daysAgo(/** @type {Date} */ now, /** @type {number} */ days, hour = 18) {
	const d = new Date(now);
	d.setUTCDate(d.getUTCDate() - days);
	d.setUTCHours(Math.min(hour, now.getUTCHours()), 0, 0, 0);
	return d.toISOString().replace('T', ' ');
}

/** Jour du calendrier local (aujourd'hui + `offset` jours), au format date PocketBase. */
function localDayPb(/** @type {Date} */ now, /** @type {number} */ offset) {
	const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
	const day = [
		d.getFullYear(),
		String(d.getMonth() + 1).padStart(2, '0'),
		String(d.getDate()).padStart(2, '0')
	].join('-');
	return `${day} 00:00:00.000Z`;
}

// ---------------------------------------------------------------------------
// Contenu de démo
// ---------------------------------------------------------------------------

/**
 * Exercices sourcés (contenu de référence, scripts/reference-content.js), tous « à valider ».
 * Les mêmes valeurs arrivent sur le serveur en ligne à chaque mise en ligne, sans seed
 * (pb_hooks/reference_content.pb.js).
 */
const EXERCISES = REFERENCE_EXERCISES;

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
 *   side: string, load?: string, custom_instructions?: string, work_seconds?: number,
 *   warmup_minutes?: number, cooldown_minutes?: number }} ItemSettings
 * @typedef {{ patient: number, title: string, goal: string, sessions_per_week: number,
 *   effort_threshold?: number, activity_goal_minutes?: number, pause?: [number, number, string],
 *   walks?: Array<[number, number] | [number, number, string]>, items: Array<[number, ItemSettings]>,
 *   heart_rate?: [number, number, number], breathing?: [number, number], safety_note?: string,
 *   sessions: Array<[number, number, number, number?, number?, number?, number?, number?]> }} ProgramSeed
 */

/**
 * Programmes : un par patient. `items` = [index de l'exercice (0-4), réglages].
 * `sessions` = jours écoulés depuis chaque séance, avec douleur avant/après, puis effort
 * ressenti (CR10) et durée en minutes (absents = séance d'avant l'effort perçu).
 * `effort_threshold` = seuil d'effort fixé par le kiné (absent = pas d'alerte d'effort).
 * `heart_rate` = FC de fin demandée (B11) : [bas, haut de la fourchette, seuil d'alerte] fixés
 * par le kiné ; 6e valeur d'une séance = FC de fin notée par le patient.
 * `breathing` = essoufflement et saturation demandés (B12) : [seuil d'essoufflement, seuil de
 * saturation] fixés par le kiné ; 7e et 8e valeurs d'une séance = essoufflement et saturation.
 */
/** @type {ProgramSeed[]} */
const PROGRAMS = [
	{
		patient: 1,
		title: 'Genou droit — phase 2',
		// Consigne de sécurité écrite par la kiné (A14), montrée au début et à la fin des séances.
		safety_note:
			'Si une douleur inhabituelle apparaît, arrête la séance et appelle-moi au cabinet (démo).',
		goal: 'Retrouver la marche sans boiterie et monter les escaliers (démo).',
		sessions_per_week: 3,
		items: [
			[2, { sets: 3, reps: 10, rest_seconds: 45, side: 'droite' }],
			[3, { sets: 2, reps: 15, rest_seconds: 30, side: 'droite' }],
			[1, { sets: 3, reps: 8, rest_seconds: 60, side: 'les_deux' }]
		],
		effort_threshold: 7,
		activity_goal_minutes: 150,
		// Minutes d'activité notées par le patient : [jours écoulés, minutes, activité (marche par défaut)].
		walks: [
			[12, 20],
			[10, 30],
			[8, 15],
			[6, 30],
			[5, 20],
			[3, 25],
			[1, 30],
			// Ajouts D14 (à la fin : les identifiants des lignes déjà là ne bougent pas) : premières
			// semaines du programme, et un peu de vélo, pour un historique lisible en démo.
			[20, 10],
			[18, 15],
			[16, 15],
			[14, 20],
			[9, 20, 'velo'],
			[4, 25, 'velo'],
			[2, 15, 'autre']
		],
		// Les deux premières séances datent d'avant l'effort perçu (rien de renseigné).
		sessions: [
			[13, 4, 3],
			[11, 4, 3],
			[9, 3, 3, 5, 20],
			[6, 3, 2, 5, 25],
			[4, 3, 2, 4, 25],
			[2, 2, 2, 4, 30]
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
		// Douleur en hausse : la kiné a mis le programme en pause (B10), du jour même à J+6.
		pause: [0, 6, 'Repos jusqu’à notre consultation de contrôle (démo).'],
		// FC de fin demandée par la kiné (B11) : fourchette 100-120, alerte à partir de 130.
		heart_rate: [100, 120, 130],
		// Essoufflement et saturation demandés (B12) : alerte à 6/10, et à 90 % ou moins
		// (valeurs de démo sous les seuils : aucune alerte de plus).
		breathing: [6, 90],
		// Douleur après en hausse : utile pour tester les alertes de la phase 5.
		sessions: [
			[12, 3, 2, 3, 20, 108, 2, 96],
			[8, 3, 3, 4, 20, 112, 3, 95],
			[5, 3, 4, 5, 25, 118, 4, 94],
			[3, 4, 5, 6, 25, 121, 5, 93],
			[1, 4, 6, 6, 15, 124, 5, 92]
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
			],
			[12, { sets: 2, hold_seconds: 60, rest_seconds: 30, side: 'gauche' }]
		],
		// Plus de séance depuis 9 jours : utile pour tester l'alerte d'inactivité.
		sessions: [
			[10, 2, 2, 3, 15],
			[9, 2, 1, 3, 15]
		]
	},
	{
		patient: 4,
		title: 'Cheville — proprioception',
		goal: 'Reprendre la course à pied (démo).',
		sessions_per_week: 5,
		// Index (base 0) dans EXERCISES : 7 montée sur pointe, 8 équilibre, 14 étirement mollet.
		items: [
			[7, { sets: 3, reps: 12, rest_seconds: 45, side: 'sans_objet' }],
			[8, { sets: 3, hold_seconds: 30, rest_seconds: 30, side: 'droite' }],
			[14, { sets: 3, hold_seconds: 30, rest_seconds: 15, side: 'droite' }]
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

	// Contenu de référence déjà en base (synchronisation à la mise en ligne) : retrouvé par son
	// slug, pour ne jamais créer un doublon.
	const exerciseBySlug = new Map(
		(await pb.list('exercises', 'id,slug')).map((r) => [r.slug, r.id])
	);
	/** @type {Array<string | undefined>} */
	const exerciseIds = EXERCISES.map((e) => exerciseBySlug.get(e.slug));
	const templateBySlug = new Map(
		(await pb.list('program_templates', 'id,slug')).map((r) => [r.slug, r.id])
	);
	const dosageByExercise = new Map(
		(await pb.list('exercise_dosages', 'id,exercise')).map((r) => [r.exercise, r.id])
	);

	const ids = {
		kine: (/** @type {number} */ n) => sid('seedkine', n),
		patientUser: (/** @type {number} */ n) => sid('seedpatu', n),
		patient: (/** @type {number} */ n) => sid('seedpati', n),
		// Exercice n (base 1) : l'identifiant déjà en base pour ce slug s'il existe (fiche créée
		// par la synchronisation du contenu de référence), sinon l'identifiant fixe du seed.
		exercise: (/** @type {number} */ n) => exerciseIds[n - 1] ?? sid('seedexer', n),
		program: (/** @type {number} */ n) => sid('seedprog', n),
		item: (/** @type {number} */ n) => sid('seeditem', n),
		session: (/** @type {number} */ n) => sid('seedsess', n),
		sessionItem: (/** @type {number} */ n) => sid('seedsitm', n),
		activity: (/** @type {number} */ n) => sid('seedacti', n),
		assessment: (/** @type {number} */ n) => sid('seedasse', n),
		stage: (/** @type {number} */ n) => sid('seedstag', n)
	};
	// Carnet d'activité de démo (C15, 20/12/2026) : les jours sont recalculés à chaque seed ; relancé
	// un autre jour, la ligne de démo n°4 tombait sur le jour d'une autre (index unique patient +
	// jour + type) et le seed échouait. Les lignes de démo sont donc effacées puis réécrites ; une
	// ligne saisie par un patient sur le même jour est gardée et seulement mise à jour.
	const existingActivities = await pb.list('daily_activities', 'id,patient,day,kind');
	for (const a of existingActivities) {
		if (a.id.startsWith('seedacti')) await pb.remove('daily_activities', a.id);
	}
	const userActivityByKey = new Map(
		existingActivities
			.filter((a) => !a.id.startsWith('seedacti'))
			.map((a) => [`${a.patient}|${a.day}|${a.kind}`, a.id])
	);
	const counts = {
		users: 0,
		patients: 0,
		exercises: 0,
		animations: 0,
		blenderAnimations: 0,
		thumbnails: 0,
		programs: 0,
		items: 0,
		sessions: 0,
		assessments: 0,
		stages: 0,
		templates: 0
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
	// Repères de dosage (kinés seulement), un par exercice, identifiant fixe.
	for (const [i, ex] of EXERCISE_LIBRARY.entries()) {
		const dosageId = dosageByExercise.get(ids.exercise(i + 1)) ?? sid('seeddosa', i + 1);
		await pb.upsert('exercise_dosages', dosageId, {
			exercise: ids.exercise(i + 1),
			dosage_reference: ex.dosage_reference
		});
	}
	// Variantes plus facile / plus difficile (choisies par le kiné, ici pour la démo)
	const exerciseIdBySlug = (/** @type {string} */ slug) => {
		const i = EXERCISES.findIndex((e) => e.slug === slug);
		if (i < 0) throw new Error(`Exercice ${slug} introuvable`);
		return ids.exercise(i + 1);
	};
	for (const link of EXERCISE_LINKS) {
		await pb.upsert('exercises', exerciseIdBySlug(link.slug), {
			easier: link.easier ? exerciseIdBySlug(link.easier) : '',
			harder: link.harder ? exerciseIdBySlug(link.harder) : ''
		});
	}
	// Vue de départ de l'animation (A3), choisie par le kiné : ici pour la démo, des mouvements
	// d'avant en arrière vus de profil et une abduction vue de face. Les autres : trois-quarts.
	const DEMO_VIEWS = {
		'elevation-jambe-tendue': 'side',
		'flexion-extension-genou-assis': 'side',
		'assis-debout-chaise': 'side',
		'abduction-hanche-couche-cote': 'front'
	};
	for (const [slug, view] of Object.entries(DEMO_VIEWS)) {
		await pb.upsert('exercises', exerciseIdBySlug(slug), { default_view: view });
	}

	// Programmes modèles (lisibles par les kinés seulement, « à valider ») : le kiné les copie
	// lui-même dans le programme d'un patient ; rien n'est relié à un patient ici.
	for (const [i, t] of PROGRAM_TEMPLATES.entries()) {
		await pb.upsert('program_templates', templateBySlug.get(t.slug) ?? sid('seedtmpl', i + 1), t);
		counts.templates++;
	}

	// Routine d'étirement rendue disponible à Léo par Camille (D17) : copie du modèle faite par
	// le kiné (le serveur déduit lui-même le champ `exercises` à partir de `items`).
	const demoRoutineIndex = PROGRAM_TEMPLATES.findIndex((t) => t.slug === 'routine-cuisses');
	const demoRoutine = PROGRAM_TEMPLATES[demoRoutineIndex];
	await pb.upsert('patient_routines', 'seedrout0000001', {
		patient: ids.patient(1),
		template: templateBySlug.get(demoRoutine.slug) ?? sid('seedtmpl', demoRoutineIndex + 1),
		title: demoRoutine.title,
		note: 'Après ta marche, quand les muscles sont chauds.',
		items: demoRoutine.items.map((it) => ({
			exercise: exerciseIdBySlug(it.exercise),
			sets: it.sets,
			reps: it.reps,
			hold_seconds: it.hold_seconds,
			rest_seconds: it.rest_seconds,
			side: it.side === 'sans_objet' ? 'sans_objet' : 'les_deux',
			note: it.note
		}))
	});

	// Animations 3D et vignettes. Clip fait dans Blender (assets-3d/exercices-blender/) s'il
	// existe, sinon clip généré par le code (assets-3d/exercices/) : voir exercise-assets.js.
	for (const [i, ex] of EXERCISES.entries()) {
		const animation = animationFile(ex.slug);
		const thumbnail = thumbnailFile(ex.slug);
		const assets = [
			animation && {
				field: 'animation',
				path: animation.path,
				name: `${ex.slug}.glb`,
				type: 'model/gltf-binary'
			},
			thumbnail && {
				field: 'thumbnail',
				path: thumbnail,
				name: `${ex.slug}.jpg`,
				type: 'image/jpeg'
			}
		];
		for (const asset of assets) {
			if (!asset) continue;
			await pb.uploadFile(
				'exercises',
				ids.exercise(i + 1),
				asset.field,
				asset.name,
				new Uint8Array(readFileSync(asset.path)),
				asset.type
			);
			if (asset.field === 'thumbnail') counts.thumbnails++;
			else if (animation?.source === 'blender') counts.blenderAnimations++;
			else counts.animations++;
		}
	}

	// Le seed vient de réécrire le contenu de référence : la mémoire de la synchronisation
	// (pb_hooks/reference_content.pb.js) est effacée, sinon elle prendrait ces fiches pour des
	// fiches modifiées par un kiné. Au prochain démarrage avec un paquet, tout est repris.
	for (const state of await pb.list('reference_sync', 'id')) {
		await pb.remove('reference_sync', state.id);
	}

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
			inactivity_days_alert: 4,
			effort_threshold: prog.effort_threshold ?? 0,
			activity_goal_minutes: prog.activity_goal_minutes ?? 0,
			pause_start: prog.pause ? localDayPb(now, prog.pause[0]) : '',
			pause_end: prog.pause ? localDayPb(now, prog.pause[1]) : '',
			pause_note: prog.pause ? prog.pause[2] : '',
			ask_heart_rate: Boolean(prog.heart_rate),
			hr_target_min: prog.heart_rate?.[0] ?? 0,
			hr_target_max: prog.heart_rate?.[1] ?? 0,
			hr_alert: prog.heart_rate?.[2] ?? 0,
			ask_dyspnea: Boolean(prog.breathing),
			dyspnea_alert: prog.breathing?.[0] ?? 0,
			ask_spo2: Boolean(prog.breathing),
			spo2_alert: prog.breathing?.[1] ?? 0,
			safety_note: prog.safety_note ?? ''
		});
		counts.programs++;

		// Carnet d'activité : jour du calendrier local, une ligne par jour et par activité.
		for (const [w, [days, minutes, kind = 'marche']] of (prog.walks ?? []).entries()) {
			const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);
			const day = [
				date.getFullYear(),
				String(date.getMonth() + 1).padStart(2, '0'),
				String(date.getDate()).padStart(2, '0')
			].join('-');
			const patientId = ids.patient(patient.n);
			await pb.upsert(
				'daily_activities',
				userActivityByKey.get(`${patientId}|${day}|${kind}`) ?? ids.activity(pi * 100 + w + 1),
				{ patient: patientId, day, kind, minutes }
			);
		}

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
				work_seconds: 0,
				warmup_minutes: 0,
				cooldown_minutes: 0,
				load: '',
				custom_instructions: '',
				...settings,
				status: 'actif',
				pause_reason: ''
			});
			counts.items++;
		}

		for (const [
			s,
			[days, painBefore, painAfter, effort, minutes, heartRate, dyspnea, spo2]
		] of prog.sessions.entries()) {
			const sessionId = ids.session(++sessionN);
			await pb.upsert('sessions', sessionId, {
				patient: ids.patient(patient.n),
				program: programId,
				performed_at: daysAgo(now, days),
				pain_before: painBefore,
				pain_after: painAfter,
				feeling: painAfter >= 5 ? 'difficile' : s % 3 === 0 ? 'facile' : 'adapte',
				comment: s === 0 ? 'Première séance à la maison (démo).' : '',
				effort_rpe: effort === undefined ? '' : String(effort),
				duration_minutes: minutes ?? 0,
				heart_rate: heartRate ?? 0,
				dyspnea: dyspnea === undefined ? '' : String(dyspnea),
				spo2: spo2 ?? 0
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

	// Fractionné guidé (idée 8, D13) : vélo d'appartement ajouté au programme de Léo, avec un
	// identifiant à part pour ne décaler aucun identifiant de la suite (exercices de programme,
	// détails de séance) : une base déjà remplie se met à jour sans rien mélanger, et les tests de
	// règles gardent leurs repères. Durées et intensité écrites par la kiné (démo) ; l'app
	// chronomètre seulement. Pas de séance passée : l'exercice vient d'être ajouté.
	await pb.upsert('program_items', 'seeditemfrac001', {
		program: ids.program(1),
		exercise: exerciseIdBySlug('velo-appartement'),
		order: 3,
		sets: 6,
		reps: 0,
		hold_seconds: 0,
		work_seconds: 120,
		rest_seconds: 60,
		warmup_minutes: 5,
		cooldown_minutes: 3,
		side: 'sans_objet',
		load: 'résistance 3 (démo)',
		custom_instructions: 'Intensité des phases actives : celle vue ensemble au cabinet (démo).',
		status: 'actif',
		pause_reason: ''
	});
	counts.items++;

	// Mesures de suivi saisies par le kiné (A8), valeurs fictives : patient, kiné, test, il y a
	// combien de jours, résultat, FC de fin (0 = non mesurée), effort Borg (0 = non noté), note.
	/** @type {[number, number, string, number, number, number, number, string][]} */
	const DEMO_ASSESSMENTS = [
		[1, 1, 'lever_chaise_30s', 42, 8, 0, 0, 'Appui d’une main sur la cuisse (démo).'],
		[1, 1, 'lever_chaise_30s', 21, 10, 0, 0, ''],
		[1, 1, 'lever_chaise_30s', 3, 12, 0, 0, ''],
		[1, 1, 'tug', 42, 13.4, 0, 0, 'Canne tenue à droite (démo).'],
		[1, 1, 'tug', 3, 10.9, 0, 0, ''],
		[2, 1, 'marche_6min', 35, 360, 118, 5, 'Arrêt de 20 s au 4e tour (démo).'],
		[2, 1, 'marche_6min', 7, 410, 112, 4, ''],
		[3, 2, 'lever_chaise_30s', 10, 11, 0, 0, '']
	];
	// Conditions de passation (tests de terrain, 20/12), par rang dans la liste ci-dessus. Le TUG
	// de Léo change d'aide technique : la fiche le signale au kiné (constat, pas jugement).
	/** @type {Record<number, Record<string, string | number>>} */
	const DEMO_CONDITIONS = {
		3: { aid: 'canne' },
		4: { aid: 'aucune' },
		5: { aid: 'aucune', stops: '1', track_m: 30, oxygen_lpm: 0, spo2: 93, dyspnea: '5' },
		6: { aid: 'aucune', stops: '0', track_m: 30, oxygen_lpm: 0, spo2: 94, dyspnea: '4' }
	};
	for (const [
		n,
		[patientN, kineN, test, days, value, heartRate, effort, note]
	] of DEMO_ASSESSMENTS.entries()) {
		await pb.upsert('assessments', ids.assessment(n + 1), {
			patient: ids.patient(patientN),
			kine: ids.kine(kineN),
			test,
			day: localDayPb(now, -days).slice(0, 10),
			value,
			heart_rate: heartRate,
			effort,
			note,
			aid: '',
			stops: '',
			track_m: 0,
			oxygen_lpm: 0,
			spo2: 0,
			dyspnea: '',
			...DEMO_CONDITIONS[n]
		});
		counts.assessments++;
	}

	// Paliers de progression planifiés par le kiné (B7) : élément du programme, dans combien de
	// jours (négatif = passé), dosage visé, appliqué il y a combien de jours (null = pas encore)
	// avec le dosage d'avant. Léo : un palier prêt (rappel au kiné), un prévu, un déjà appliqué.
	/** @type {[number, number, {sets: number, reps: number, hold_seconds: number, rest_seconds: number, load: string}, number | null, object | null, string][]} */
	const DEMO_STAGES = [
		[1, -1, { sets: 3, reps: 12, hold_seconds: 0, rest_seconds: 45, load: '' }, null, null, ''],
		[
			3,
			10,
			{ sets: 3, reps: 10, hold_seconds: 0, rest_seconds: 60, load: '' },
			null,
			null,
			'Si la douleur reste ≤ 3/10 (démo).'
		],
		[
			2,
			-7,
			{ sets: 2, reps: 15, hold_seconds: 0, rest_seconds: 30, load: '' },
			7,
			{ sets: 2, reps: 12, hold_seconds: 0, rest_seconds: 30, load: '' },
			''
		]
	];
	for (const [
		n,
		[itemN, inDays, dosage, appliedDaysAgo, previous, note]
	] of DEMO_STAGES.entries()) {
		await pb.upsert('item_stages', ids.stage(n + 1), {
			item: ids.item(itemN),
			due_day: localDayPb(now, inDays).slice(0, 10),
			...dosage,
			note,
			applied_at: appliedDaysAgo === null ? '' : daysAgo(now, appliedDaysAgo, 9),
			previous
		});
		counts.stages++;
	}

	// Palier du fractionné de Léo (idée 11, D15) : dans 7 jours, intervalles actifs de 2 min 30.
	// Identifiant à part, comme l'exercice (aucun décalage des identifiants numérotés).
	await pb.upsert('item_stages', 'seedstagfrac001', {
		item: 'seeditemfrac001',
		due_day: localDayPb(now, 7).slice(0, 10),
		sets: 6,
		reps: 0,
		hold_seconds: 0,
		rest_seconds: 60,
		load: 'résistance 3 (démo)',
		work_seconds: 150,
		warmup_minutes: 5,
		cooldown_minutes: 3,
		note: 'Si l’effort ressenti reste comme prévu ensemble (démo).',
		applied_at: '',
		previous: null
	});
	counts.stages++;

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
