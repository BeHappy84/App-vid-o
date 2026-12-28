/**
 * Tests des règles d'accès (cahier des charges, sections 2.5 et 6) sur un vrai PocketBase
 * peuplé par le seed. Chaque test se connecte avec un compte précis et vérifie ce qu'il
 * peut — et surtout ne peut PAS — lire ou écrire.
 */
import PocketBase, { ClientResponseError } from 'pocketbase';
import { beforeAll, describe, expect, inject, it } from 'vitest';
import { EXERCISE_LIBRARY } from '../../../scripts/exercise-library.js';
import { DEMO_PASSWORD, EMAIL, ID, SUPERUSER } from './fixtures.ts';

const url = inject('pbUrl');

const COLLECTIONS = [
	'users',
	'patients',
	'patient_notes',
	'invitations',
	'exercises',
	'exercise_dosages',
	'programs',
	'program_items',
	'sessions',
	'session_items',
	'alerts',
	'daily_activities',
	'assessments',
	'program_templates',
	'patient_routines'
] as const;

// ---------- Aides ----------

function client(): PocketBase {
	const pb = new PocketBase(url);
	pb.autoCancellation(false);
	return pb;
}

async function login(email: string): Promise<PocketBase> {
	const pb = client();
	await pb.collection('users').authWithPassword(email, DEMO_PASSWORD);
	return pb;
}

async function superuser(): Promise<PocketBase> {
	const pb = client();
	await pb.collection('_superusers').authWithPassword(SUPERUSER.email, SUPERUSER.password);
	return pb;
}

/** Identifiants de tous les enregistrements visibles dans une collection. */
async function visibleIds(pb: PocketBase, collection: string): Promise<string[]> {
	const records = await pb.collection(collection).getFullList({ fields: 'id' });
	return records.map((r) => r.id).sort();
}

/** La requête doit être refusée par le serveur (règle non satisfaite). */
async function expectDenied(promise: Promise<unknown>): Promise<void> {
	const err = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(err, 'la requête aurait dû être refusée').toBeInstanceOf(ClientResponseError);
	expect([400, 403, 404]).toContain((err as ClientResponseError).status);
}

const sorted = (...ids: string[]) => [...ids].sort();

// ---------- Comptes ----------

let admin: PocketBase;
let camille: PocketBase; // kiné 1
let dominique: PocketBase; // kiné 2
let leo: PocketBase; // patient de Camille
let hugo: PocketBase; // patient de Dominique

beforeAll(async () => {
	[admin, camille, dominique, leo, hugo] = await Promise.all([
		superuser(),
		login(EMAIL.kine1),
		login(EMAIL.kine2),
		login(EMAIL.leo),
		login(EMAIL.hugo)
	]);
});

// ===========================================================================

describe('visiteur non connecté', () => {
	it.each(COLLECTIONS)('ne lit rien dans « %s »', async (collection) => {
		const pb = client();
		const result = await pb
			.collection(collection)
			.getList(1, 50)
			.then(
				(r) => r.items,
				() => []
			);
		expect(result).toEqual([]);
	});

	it('ne lit pas la fiche d’une patiente sans compte (champ `user` vide)', async () => {
		// Régression : sans connexion, @request.auth.id vaut "" et `user = @request.auth.id`
		// était vrai pour les fiches dont `user` est vide.
		await expectDenied(client().collection('patients').getOne(ID.patientJade));
		await expectDenied(client().collection('programs').getOne(ID.programJade));
	});

	it('ne lit ni ne modifie un repère de dosage', async () => {
		await expectDenied(client().collection('exercise_dosages').getOne(ID.dosage(1)));
		await expectDenied(
			client().collection('exercise_dosages').update(ID.dosage(1), { dosage_reference: 'x' })
		);
		await expectDenied(
			client()
				.collection('exercise_dosages')
				.create({ exercise: ID.exercise(1), dosage_reference: 'x' })
		);
	});

	it('ne peut pas créer de compte (pas d’inscription publique)', async () => {
		await expectDenied(
			client().collection('users').create({
				email: 'intrus@exemple.test',
				password: 'motdepasse123',
				passwordConfirm: 'motdepasse123',
				name: 'Intrus',
				role: 'kine'
			})
		);
	});
});

// ===========================================================================

describe('patient (Léo)', () => {
	it('ne voit que sa propre fiche', async () => {
		expect(await visibleIds(leo, 'patients')).toEqual([ID.patientLeo]);
		await expectDenied(leo.collection('patients').getOne(ID.patientRose));
		await expectDenied(leo.collection('patients').getOne(ID.patientHugo));
	});

	it('ne voit pas les notes privées du kiné, même celles qui le concernent', async () => {
		expect(await visibleIds(leo, 'patient_notes')).toEqual([]);
		await expectDenied(leo.collection('patient_notes').getOne(ID.noteLeo));
	});

	it('ne voit ni invitations ni alertes', async () => {
		expect(await visibleIds(leo, 'invitations')).toEqual([]);
		expect(await visibleIds(leo, 'alerts')).toEqual([]);
	});

	it('ne voit que son programme et ses exercices de programme', async () => {
		expect(await visibleIds(leo, 'programs')).toEqual([ID.programLeo]);
		const items = await leo.collection('program_items').getFullList();
		// 3 exercices + le vélo en fractionné (D13, identifiant à part : ID.itemLeoInterval).
		expect(items).toHaveLength(4);
		expect(items.every((i) => i.program === ID.programLeo)).toBe(true);
		// Fractionné : le patient lit les durées fixées par le kiné, sans pouvoir les changer.
		const interval = items.find((i) => i.id === ID.itemLeoInterval);
		expect(interval?.work_seconds).toBe(120);
		await expectDenied(
			leo.collection('program_items').update(ID.itemLeoInterval, { work_seconds: 600 })
		);
		await expectDenied(leo.collection('program_items').getOne(ID.itemRose1));
	});

	it('ne voit que ses séances', async () => {
		const sessions = await leo.collection('sessions').getFullList();
		expect(sessions.length).toBeGreaterThan(0);
		expect(sessions.every((s) => s.patient === ID.patientLeo)).toBe(true);
		const items = await leo.collection('session_items').getFullList({ expand: 'session' });
		expect(items.every((i) => i.expand?.session?.patient === ID.patientLeo)).toBe(true);
	});

	it('voit son compte et celui de son kiné, pas les autres', async () => {
		expect(await visibleIds(leo, 'users')).toEqual(sorted(ID.userLeo, ID.kine1));
	});

	it('voit les exercices de son programme (même non validés) et les exercices validés', async () => {
		// Programme de Léo : exercices 2, 3, 4 et le vélo d'appartement du fractionné (tous
		// « a_valider » dans le seed), plus les 4 fiches de la routine d'étirement « cuisses »
		// que Camille lui a rendue disponible (D17 : 34, 35, 48, 50).
		expect(await visibleIds(leo, 'exercises')).toEqual(
			sorted(
				ID.exercise(2),
				ID.exercise(3),
				ID.exercise(4),
				ID.exercise(34),
				ID.exercise(35),
				ID.exercise(48),
				ID.exercise(50),
				ID.exercise(157)
			)
		);
		await expectDenied(leo.collection('exercises').getOne(ID.exercise(5)));

		// Une fois l'exercice 5 validé, tout utilisateur connecté le voit.
		await admin.collection('exercises').update(ID.exercise(5), { status: 'valide' });
		try {
			expect(await visibleIds(leo, 'exercises')).toContain(ID.exercise(5));
		} finally {
			await admin.collection('exercises').update(ID.exercise(5), { status: 'a_valider' });
		}
	});

	it('ne peut modifier ni sa fiche, ni son programme, ni son rôle', async () => {
		await expectDenied(leo.collection('patients').update(ID.patientLeo, { reason: 'piraté' }));
		await expectDenied(leo.collection('programs').update(ID.programLeo, { pain_threshold: 10 }));
		await expectDenied(leo.collection('program_items').update(ID.itemLeo1, { sets: 1 }));
		await expectDenied(leo.collection('exercises').update(ID.exercise(2), { muscles: 'piraté' }));
		await expectDenied(leo.collection('users').update(ID.userLeo, { role: 'kine' }));
		// …mais peut changer son propre nom.
		const me = await leo.collection('users').update(ID.userLeo, { name: 'Léo Fictif' });
		expect(me.role).toBe('patient');
	});

	it('ne peut rien créer côté kiné (patient, note, programme, exercice, alerte)', async () => {
		await expectDenied(
			leo.collection('patients').create({ kine: ID.userLeo, first_name: 'X', last_name: 'Y' })
		);
		await expectDenied(
			leo.collection('patient_notes').create({ patient: ID.patientLeo, kine: ID.kine1, text: 'x' })
		);
		await expectDenied(
			leo.collection('programs').create({
				patient: ID.patientLeo,
				kine: ID.kine1,
				title: 'x',
				start_date: '2026-01-01',
				sessions_per_week: 3
			})
		);
		await expectDenied(
			leo.collection('exercises').create({
				slug: 'pirate',
				title: 'x',
				body_areas: ['genou'],
				type: 'mobilite',
				level: 1,
				status: 'valide',
				author: ID.userLeo
			})
		);
		await expectDenied(
			leo.collection('alerts').create({
				patient: ID.patientLeo,
				kine: ID.kine1,
				type: 'inactivite',
				message: 'x'
			})
		);
	});

	describe('enregistrement d’une séance', () => {
		let sessionId = '';

		it('crée une séance sur son programme actif, datée par le serveur', async () => {
			const session = await leo.collection('sessions').create({
				patient: ID.patientLeo,
				program: ID.programLeo,
				pain_before: 3,
				pain_after: 2,
				feeling: 'adapte',
				// Tentative d'antidater : ignorée, le serveur impose la date du jour.
				performed_at: '2020-01-01 10:00:00.000Z'
			});
			sessionId = session.id;
			const performed = new Date(session.performed_at.replace(' ', 'T')).getTime();
			expect(Math.abs(Date.now() - performed)).toBeLessThan(60_000);
		});

		it('ajoute le détail d’un exercice de son programme', async () => {
			const item = await leo.collection('session_items').create({
				session: sessionId,
				program_item: ID.itemLeo1,
				done: true,
				sets_done: 3,
				pain: 2
			});
			expect(item.session).toBe(sessionId);
		});

		it('ne peut pas y ajouter un exercice d’un autre programme', async () => {
			await expectDenied(
				leo.collection('session_items').create({
					session: sessionId,
					program_item: ID.itemRose1,
					done: true
				})
			);
		});

		it('ne peut ni modifier ni supprimer une séance après coup', async () => {
			await expectDenied(leo.collection('sessions').update(sessionId, { pain_after: 0 }));
			await expectDenied(leo.collection('sessions').delete(sessionId));
			const [item] = await leo.collection('session_items').getFullList({
				filter: `session = "${sessionId}"`
			});
			await expectDenied(leo.collection('session_items').update(item.id, { pain: 0 }));
			await expectDenied(leo.collection('session_items').delete(item.id));
		});

		it('ne peut pas créer de séance pour un autre patient ou sur un autre programme', async () => {
			await expectDenied(
				leo.collection('sessions').create({ patient: ID.patientRose, program: ID.programRose })
			);
			await expectDenied(
				leo.collection('sessions').create({ patient: ID.patientLeo, program: ID.programRose })
			);
		});

		it('ne peut pas créer de séance sur un programme inactif', async () => {
			await admin.collection('programs').update(ID.programLeo, { active: false });
			try {
				await expectDenied(
					leo.collection('sessions').create({ patient: ID.patientLeo, program: ID.programLeo })
				);
			} finally {
				await admin.collection('programs').update(ID.programLeo, { active: true });
			}
		});

		it('un autre patient ne voit pas cette séance', async () => {
			await expectDenied(hugo.collection('sessions').getOne(sessionId));
		});
	});
});

// ===========================================================================

describe('kiné (Camille)', () => {
	it('ne voit que ses patients', async () => {
		expect(await visibleIds(camille, 'patients')).toEqual(sorted(ID.patientLeo, ID.patientRose));
		await expectDenied(camille.collection('patients').getOne(ID.patientHugo));
	});

	it('voit son compte et ceux de ses patients, pas ceux des autres', async () => {
		expect(await visibleIds(camille, 'users')).toEqual(sorted(ID.kine1, ID.userLeo, ID.userRose));
	});

	it('ne voit que les programmes, séances et invitations de ses patients', async () => {
		expect(await visibleIds(camille, 'programs')).toEqual(sorted(ID.programLeo, ID.programRose));
		const sessions = await camille.collection('sessions').getFullList();
		expect(sessions.length).toBeGreaterThan(0);
		expect(sessions.every((s) => [ID.patientLeo, ID.patientRose].includes(s.patient))).toBe(true);
		expect(await visibleIds(camille, 'invitations')).toEqual([]);
		await expectDenied(camille.collection('invitations').getOne(ID.invitationJade));
	});

	it('gère ses notes privées, invisibles pour les autres kinés', async () => {
		expect(await visibleIds(camille, 'patient_notes')).toEqual([ID.noteLeo]);
		expect(await visibleIds(dominique, 'patient_notes')).toEqual([]);
		const note = await camille
			.collection('patient_notes')
			.create({ patient: ID.patientRose, kine: ID.kine1, text: 'Note de test' });
		await camille.collection('patient_notes').update(note.id, { text: 'Modifiée' });
		await camille.collection('patient_notes').delete(note.id);
	});

	it('ne peut pas écrire de note sur le patient d’un autre kiné', async () => {
		await expectDenied(
			camille
				.collection('patient_notes')
				.create({ patient: ID.patientHugo, kine: ID.kine1, text: 'x' })
		);
	});

	it('crée un patient pour elle-même uniquement, sans pouvoir lier un compte', async () => {
		const created = await camille
			.collection('patients')
			.create({ kine: ID.kine1, first_name: 'Nouveau', last_name: 'Testeur' });
		expect(created.kine).toBe(ID.kine1);

		await expectDenied(
			camille.collection('patients').create({ kine: ID.kine2, first_name: 'X', last_name: 'Y' })
		);
		await expectDenied(
			camille.collection('patients').create({
				kine: ID.kine1,
				user: ID.userHugo,
				first_name: 'X',
				last_name: 'Y'
			})
		);
		await expectDenied(camille.collection('patients').update(created.id, { user: ID.userHugo }));
		await expectDenied(camille.collection('patients').update(created.id, { kine: ID.kine2 }));
		await camille.collection('patients').delete(created.id);
	});

	it('crée une invitation dont le code est généré par le serveur', async () => {
		const patient = await camille
			.collection('patients')
			.create({ kine: ID.kine1, first_name: 'Invité', last_name: 'Test' });
		const invitation = await camille
			.collection('invitations')
			.create({ patient: patient.id, expires_at: '2099-01-01 00:00:00.000Z' });
		expect(invitation.code).toMatch(/^[A-HJKMNP-Z2-9]{8}$/);
		expect(invitation.used).toBe(false);

		// Ni code choisi, ni invitation déjà « utilisée », ni modification, ni patient d'un autre.
		await expectDenied(
			camille.collection('invitations').create({
				patient: patient.id,
				code: 'AAAAAAAA',
				expires_at: '2099-01-01 00:00:00.000Z'
			})
		);
		await expectDenied(
			camille
				.collection('invitations')
				.create({ patient: patient.id, used: true, expires_at: '2099-01-01 00:00:00.000Z' })
		);
		await expectDenied(camille.collection('invitations').update(invitation.id, { used: true }));
		await expectDenied(
			camille
				.collection('invitations')
				.create({ patient: ID.patientJade, expires_at: '2099-01-01 00:00:00.000Z' })
		);
		await camille.collection('patients').delete(patient.id);
	});

	it('crée des programmes pour ses patients, avec les réglages de sécurité par défaut', async () => {
		const program = await camille.collection('programs').create({
			patient: ID.patientLeo,
			kine: ID.kine1,
			title: 'Programme suivant (inactif)',
			start_date: '2026-12-01 00:00:00.000Z',
			sessions_per_week: 2,
			active: false
		});
		expect(program.pain_threshold).toBe(6);
		expect(program.auto_pause_on_pain).toBe(true);
		expect(program.inactivity_days_alert).toBe(4);

		// Les valeurs envoyées par le kiné priment sur les défauts.
		const custom = await camille.collection('programs').create({
			patient: ID.patientLeo,
			kine: ID.kine1,
			title: 'Réglages perso',
			start_date: '2026-12-01 00:00:00.000Z',
			sessions_per_week: 2,
			active: false,
			pain_threshold: 0,
			auto_pause_on_pain: false,
			inactivity_days_alert: 10
		});
		expect(custom.pain_threshold).toBe(0);
		expect(custom.auto_pause_on_pain).toBe(false);
		expect(custom.inactivity_days_alert).toBe(10);

		await camille.collection('programs').delete(program.id);
		await camille.collection('programs').delete(custom.id);
	});

	it('ne peut pas avoir deux programmes actifs pour un même patient', async () => {
		await expectDenied(
			camille.collection('programs').create({
				patient: ID.patientLeo,
				kine: ID.kine1,
				title: 'Doublon actif',
				start_date: '2026-12-01 00:00:00.000Z',
				sessions_per_week: 2,
				active: true
			})
		);
	});

	it('ne peut pas créer de programme pour le patient d’un autre kiné', async () => {
		for (const kine of [ID.kine1, ID.kine2]) {
			await expectDenied(
				camille.collection('programs').create({
					patient: ID.patientHugo,
					kine,
					title: 'x',
					start_date: '2026-12-01 00:00:00.000Z',
					sessions_per_week: 2
				})
			);
		}
	});

	it('gère les exercices de ses programmes, pas ceux des autres', async () => {
		const item = await camille.collection('program_items').create({
			program: ID.programLeo,
			exercise: ID.exercise(1),
			sets: 2,
			reps: 10,
			side: 'les_deux',
			status: 'actif'
		});
		await camille
			.collection('program_items')
			.update(item.id, { status: 'en_pause', pause_reason: 'Test' });
		await expectDenied(
			camille.collection('program_items').update(item.id, { program: ID.programHugo })
		);
		await camille.collection('program_items').delete(item.id);

		await expectDenied(
			camille.collection('program_items').create({
				program: ID.programHugo,
				exercise: ID.exercise(1),
				sets: 2,
				side: 'les_deux',
				status: 'actif'
			})
		);
		await expectDenied(camille.collection('program_items').update(ID.itemHugo1, { sets: 1 }));
	});

	it('ne peut pas créer, modifier ou supprimer une séance', async () => {
		await expectDenied(
			camille.collection('sessions').create({ patient: ID.patientLeo, program: ID.programLeo })
		);
		const [session] = await camille.collection('sessions').getFullList();
		await expectDenied(camille.collection('sessions').update(session.id, { pain_after: 0 }));
		await expectDenied(camille.collection('sessions').delete(session.id));
	});

	describe('bibliothèque d’exercices', () => {
		it('lit tous les exercices, quel que soit leur statut', async () => {
			expect(await visibleIds(camille, 'exercises')).toHaveLength(EXERCISE_LIBRARY.length);
		});

		it('modifie les champs sourcés (muscles, sources)', async () => {
			const before = await admin.collection('exercises').getOne(ID.exercise(1));
			try {
				await camille.collection('exercises').update(ID.exercise(1), {
					muscles: 'Grand fessier (modifié)',
					sources: 'Référence modifiée'
				});
				const after = await admin.collection('exercises').getOne(ID.exercise(1));
				expect(after.muscles).toBe('Grand fessier (modifié)');
				expect(after.sources).toBe('Référence modifiée');
			} finally {
				await admin.collection('exercises').update(ID.exercise(1), {
					muscles: before.muscles,
					sources: before.sources
				});
			}
		});

		it('crée et modifie des exercices, sans usurper l’auteur ni supprimer', async () => {
			const ex = await camille.collection('exercises').create({
				slug: 'exercice-de-test',
				title: 'Exercice de test',
				body_areas: ['genou'],
				type: 'mobilite',
				level: 1,
				status: 'brouillon',
				author: ID.kine1
			});
			await dominique.collection('exercises').update(ex.id, { title: 'Modifié par un collègue' });
			// Vue 3D de départ : réglée par un kiné, valeur hors liste refusée.
			const viewed = await camille.collection('exercises').update(ex.id, { default_view: 'side' });
			expect(viewed.default_view).toBe('side');
			await expectDenied(camille.collection('exercises').update(ex.id, { default_view: 'dessus' }));
			await expectDenied(dominique.collection('exercises').update(ex.id, { author: ID.kine2 }));
			await expectDenied(camille.collection('exercises').delete(ex.id));
			await expectDenied(
				camille.collection('exercises').create({
					slug: 'faux-auteur',
					title: 'x',
					body_areas: ['genou'],
					type: 'mobilite',
					level: 1,
					status: 'brouillon',
					author: ID.kine2
				})
			);
			await admin.collection('exercises').delete(ex.id);
		});
	});

	describe('alertes', () => {
		let alertCamille = '';
		let alertDominique = '';

		beforeAll(async () => {
			// Créées par l'admin, comme le feront les hooks serveur en phase 5.
			alertCamille = (
				await admin.collection('alerts').create({
					patient: ID.patientRose,
					kine: ID.kine1,
					type: 'douleur_en_hausse',
					message: 'Test : douleur en hausse'
				})
			).id;
			alertDominique = (
				await admin.collection('alerts').create({
					patient: ID.patientHugo,
					kine: ID.kine2,
					type: 'inactivite',
					message: 'Test : inactivité'
				})
			).id;
		});

		it('ne voit que ses alertes', async () => {
			// Le seed en crée aussi (séances de Rose, inactivité) : on vérifie le propriétaire.
			const mine = await camille.collection('alerts').getFullList({ fields: 'id,kine' });
			expect(mine.map((a) => a.id)).toContain(alertCamille);
			expect(mine.map((a) => a.id)).not.toContain(alertDominique);
			expect(mine.every((a) => a.kine === ID.kine1)).toBe(true);
			const theirs = await dominique.collection('alerts').getFullList({ fields: 'id,kine' });
			expect(theirs.map((a) => a.id)).toContain(alertDominique);
			expect(theirs.every((a) => a.kine === ID.kine2)).toBe(true);
		});

		it('peut seulement marquer une alerte comme lue', async () => {
			const updated = await camille.collection('alerts').update(alertCamille, { read: true });
			expect(updated.read).toBe(true);
			await expectDenied(camille.collection('alerts').update(alertCamille, { message: 'effacé' }));
			await expectDenied(camille.collection('alerts').update(alertCamille, { type: 'inactivite' }));
			await expectDenied(camille.collection('alerts').delete(alertCamille));
			await expectDenied(dominique.collection('alerts').update(alertCamille, { read: false }));
		});

		it('ne peut pas créer d’alerte elle-même', async () => {
			await expectDenied(
				camille.collection('alerts').create({
					patient: ID.patientLeo,
					kine: ID.kine1,
					type: 'inactivite',
					message: 'x'
				})
			);
		});
	});
});

// ===========================================================================

describe('autre kiné (Dominique)', () => {
	it('ne voit que ses propres patients, programmes et séances', async () => {
		expect(await visibleIds(dominique, 'patients')).toEqual(sorted(ID.patientHugo, ID.patientJade));
		expect(await visibleIds(dominique, 'programs')).toEqual(sorted(ID.programHugo, ID.programJade));
		const sessions = await dominique.collection('sessions').getFullList();
		expect(sessions.every((s) => s.patient === ID.patientHugo)).toBe(true);
		await expectDenied(dominique.collection('patients').getOne(ID.patientLeo));
		await expectDenied(dominique.collection('patients').update(ID.patientLeo, { reason: 'x' }));
		await expectDenied(dominique.collection('patients').delete(ID.patientLeo));
	});

	it('voit l’invitation en attente de sa patiente', async () => {
		expect(await visibleIds(dominique, 'invitations')).toEqual([ID.invitationJade]);
	});
});

// ---------------------------------------------------------------------------------------------
// Repères de dosage (collection `exercise_dosages`, tâche A1) : information pour le kiné, que le
// patient ne doit obtenir par AUCUNE requête (lecture, liste, expand, filtre).
// ---------------------------------------------------------------------------------------------

describe('repères de dosage (kinés seulement)', () => {
	const DOSAGE_VIA = 'exercise_dosages_via_exercise';

	describe('patient (Léo)', () => {
		it('ne liste ni ne lit aucun repère, même pour un exercice de son programme', async () => {
			expect(await visibleIds(leo, 'exercise_dosages')).toEqual([]);
			// Exercice 2 : dans le programme de Léo.
			await expectDenied(leo.collection('exercise_dosages').getOne(ID.dosage(2)));
			await expectDenied(leo.collection('exercise_dosages').getOne(ID.dosage(1)));
		});

		it('ne le reçoit pas avec l’exercice, ni par expand depuis l’exercice', async () => {
			const ex = await leo.collection('exercises').getOne(ID.exercise(2), { expand: DOSAGE_VIA });
			expect(ex).not.toHaveProperty('dosage_reference');
			expect(ex.expand?.[DOSAGE_VIA]).toBeUndefined();
		});

		it('ne le reçoit pas par expand depuis son programme', async () => {
			const items = await leo
				.collection('program_items')
				.getFullList({ expand: `exercise.${DOSAGE_VIA}` });
			expect(items).toHaveLength(4);
			for (const item of items) {
				const exercise = item.expand?.exercise;
				expect(exercise, 'l’exercice lui-même reste visible').toBeTruthy();
				expect(exercise).not.toHaveProperty('dosage_reference');
				expect(exercise.expand?.[DOSAGE_VIA]).toBeUndefined();
			}
		});

		it('ne peut pas deviner le repère par un filtre', async () => {
			// Un filtre qui « réussit » trahirait le contenu, lettre par lettre.
			const filter = `${DOSAGE_VIA}.dosage_reference != ""`;
			expect(await leo.collection('exercises').getFullList({ filter, fields: 'id' })).toEqual([]);
			expect(
				await leo
					.collection('program_items')
					.getFullList({ filter: `exercise.${filter}`, fields: 'id' })
			).toEqual([]);
			// Témoin : le même filtre trouve bien l’exercice pour un kiné.
			expect(
				await camille.collection('exercises').getFullList({ filter, fields: 'id' })
			).not.toHaveLength(0);
		});

		it('ne peut ni créer, ni modifier, ni supprimer un repère', async () => {
			await expectDenied(
				leo.collection('exercise_dosages').update(ID.dosage(2), { dosage_reference: 'piraté' })
			);
			await expectDenied(
				leo
					.collection('exercise_dosages')
					.create({ exercise: ID.exercise(2), dosage_reference: 'piraté' })
			);
			await expectDenied(leo.collection('exercise_dosages').delete(ID.dosage(2)));
			const unchanged = await admin.collection('exercise_dosages').getOne(ID.dosage(2));
			expect(unchanged.dosage_reference).toBe(EXERCISE_LIBRARY[1].dosage_reference);
		});
	});

	describe('kiné', () => {
		it('lit les repères de toute la bibliothèque, et par expand depuis l’exercice', async () => {
			expect(await visibleIds(camille, 'exercise_dosages')).toHaveLength(EXERCISE_LIBRARY.length);
			expect(await visibleIds(dominique, 'exercise_dosages')).toHaveLength(EXERCISE_LIBRARY.length);
			const dosage = await camille.collection('exercise_dosages').getOne(ID.dosage(1));
			expect(dosage.exercise).toBe(ID.exercise(1));
			expect(dosage.dosage_reference).toBe(EXERCISE_LIBRARY[0].dosage_reference);
			const ex = await camille
				.collection('exercises')
				.getOne(ID.exercise(1), { expand: DOSAGE_VIA });
			// Index unique sur `exercise` : PocketBase renvoie un seul enregistrement (pas une liste).
			expect(ex.expand?.[DOSAGE_VIA]?.id).toBe(ID.dosage(1));
		});

		it('modifie un repère, sans pouvoir le rattacher à un autre exercice', async () => {
			try {
				await camille
					.collection('exercise_dosages')
					.update(ID.dosage(1), { dosage_reference: 'Repère modifié' });
				const after = await admin.collection('exercise_dosages').getOne(ID.dosage(1));
				expect(after.dosage_reference).toBe('Repère modifié');
				await expectDenied(
					camille.collection('exercise_dosages').update(ID.dosage(1), { exercise: ID.exercise(3) })
				);
			} finally {
				await admin
					.collection('exercise_dosages')
					.update(ID.dosage(1), { dosage_reference: EXERCISE_LIBRARY[0].dosage_reference });
			}
		});

		it('crée le repère d’un nouvel exercice (un seul par exercice), sans le supprimer', async () => {
			const ex = await camille.collection('exercises').create({
				slug: 'exercice-repere-test',
				title: 'Exercice repère test',
				body_areas: ['genou'],
				type: 'mobilite',
				level: 1,
				status: 'brouillon',
				author: ID.kine1
			});
			try {
				const dosage = await camille
					.collection('exercise_dosages')
					.create({ exercise: ex.id, dosage_reference: '2 × 10' });
				// Un deuxième repère pour le même exercice est refusé (lien 1-1).
				await expectDenied(
					dominique
						.collection('exercise_dosages')
						.create({ exercise: ex.id, dosage_reference: 'doublon' })
				);
				await expectDenied(camille.collection('exercise_dosages').delete(dosage.id));
			} finally {
				// Supprimer l'exercice supprime son repère (cascade).
				await admin.collection('exercises').delete(ex.id);
			}
			expect(
				await admin.collection('exercise_dosages').getFullList({ filter: `exercise = "${ex.id}"` })
			).toEqual([]);
		});

		it('enregistre l’exercice et son repère dans la même transaction (formulaire)', async () => {
			const batch = camille.createBatch();
			batch.collection('exercises').update(ID.exercise(1), { title: 'Titre modifié' });
			batch.collection('exercise_dosages').update(ID.dosage(1), { exercise: ID.exercise(3) });
			await expectDenied(batch.send());
			// Le repère refusé annule aussi la modification de l'exercice.
			const ex = await admin.collection('exercises').getOne(ID.exercise(1));
			expect(ex.title).toBe(EXERCISE_LIBRARY[0].title);
		});
	});
});

// ---------------------------------------------------------------------------------------------
// Activation des comptes patients (phase 4) — routes de pb_hooks/patient_accounts.pb.js
// ---------------------------------------------------------------------------------------------

describe('activation de compte patient (code d’invitation)', () => {
	const NEW_PASSWORD = 'nouveau-mdp-123';

	/** Appelle une route d'activation ; renvoie le statut et le corps de la réponse. */
	async function call(
		route: 'check' | 'activate',
		body: Record<string, unknown>
	): Promise<{ status: number; data: Record<string, unknown> }> {
		try {
			const data = await client().send(`/api/kinesuivi/invitation/${route}`, {
				method: 'POST',
				body
			});
			return { status: 200, data };
		} catch (err) {
			const e = err as ClientResponseError;
			return { status: e.status, data: e.response };
		}
	}

	async function jadeCode(): Promise<string> {
		const su = await superuser();
		return (await su.collection('invitations').getOne(ID.invitationJade)).code as string;
	}

	it('refuse un code inconnu ou mal formé', async () => {
		expect((await call('check', { code: 'ABCDEFGH' })).status).toBe(400);
		expect((await call('check', { code: '' })).status).toBe(400);
	});

	it('reconnaît un code valable, même tapé en minuscules avec un espace', async () => {
		const code = await jadeCode();
		const res = await call('check', { code: `${code.slice(0, 4).toLowerCase()} ${code.slice(4)}` });
		expect(res.status).toBe(200);
		expect(res.data).toEqual({ firstName: 'Jade', hasAccount: false, username: '' });
	});

	it('vérifie identifiant et mot de passe sans consommer le code', async () => {
		const code = await jadeCode();
		const res = await call('activate', {
			code,
			username: 'J',
			password: 'court',
			passwordConfirm: 'court'
		});
		expect(res.status).toBe(400);
		const fields = (res.data as { data: Record<string, unknown> }).data;
		expect(Object.keys(fields).sort()).toEqual(['password', 'username']);
		const res2 = await call('activate', {
			code,
			username: 'jade',
			password: NEW_PASSWORD,
			passwordConfirm: 'autre-chose-123'
		});
		expect(Object.keys((res2.data as { data: object }).data)).toEqual(['passwordConfirm']);
		const su = await superuser();
		expect((await su.collection('invitations').getOne(ID.invitationJade)).used).toBe(false);
	});

	it('refuse un identifiant déjà pris (majuscules comprises)', async () => {
		const res = await call('activate', {
			code: await jadeCode(),
			username: 'LEO',
			password: NEW_PASSWORD,
			passwordConfirm: NEW_PASSWORD
		});
		expect(res.status).toBe(400);
		expect(Object.keys((res.data as { data: object }).data)).toEqual(['username']);
	});

	it('crée un compte PATIENT (rôle imposé), le lie à la fiche et connecte le patient', async () => {
		const code = await jadeCode();
		const res = await call('activate', {
			code,
			username: 'Jade.Test',
			password: NEW_PASSWORD,
			passwordConfirm: NEW_PASSWORD,
			role: 'kine' // tentative d'élévation : ignorée
		});
		expect(res.status).toBe(200);
		const record = res.data.record as Record<string, unknown>;
		expect(record.role).toBe('patient');
		expect(record.username).toBe('jade.test');
		expect(typeof res.data.token).toBe('string');

		const su = await superuser();
		expect((await su.collection('patients').getOne(ID.patientJade)).user).toBe(record.id);
		expect((await su.collection('invitations').getOne(ID.invitationJade)).used).toBe(true);

		// Connexion avec l'identifiant (pas d'e-mail), puis accès à sa propre fiche seulement.
		const jade = client();
		await jade.collection('users').authWithPassword('jade.test', NEW_PASSWORD);
		expect(await visibleIds(jade, 'patients')).toEqual([ID.patientJade]);
		// Il ne peut pas changer son identifiant lui-même.
		await expectDenied(jade.collection('users').update(String(record.id), { username: 'autre' }));

		// Le code ne sert qu'une fois.
		expect((await call('check', { code })).status).toBe(400);
	});

	it('le kiné voit l’identifiant de ses patients', async () => {
		const camille = await login(EMAIL.kine1);
		expect((await camille.collection('users').getOne(ID.userLeo)).username).toBe('leo');
	});

	it('refuse un code expiré', async () => {
		const dominique = await login(EMAIL.kine2);
		const inv = await dominique.collection('invitations').create({
			patient: ID.patientHugo,
			expires_at: '2020-01-01 00:00:00.000Z'
		});
		expect((await call('check', { code: inv.code })).status).toBe(400);
	});

	it('mot de passe oublié : un nouveau code change le mot de passe du compte existant', async () => {
		const dominique = await login(EMAIL.kine2);
		const inv = await dominique.collection('invitations').create({
			patient: ID.patientJade,
			expires_at: new Date(Date.now() + 86400000).toISOString().replace('T', ' ')
		});
		const check = await call('check', { code: inv.code });
		expect(check.data).toEqual({ firstName: 'Jade', hasAccount: true, username: 'jade.test' });

		const res = await call('activate', {
			code: inv.code,
			username: '',
			password: 'encore-un-autre-456',
			passwordConfirm: 'encore-un-autre-456'
		});
		expect(res.status).toBe(200);
		expect((res.data.record as { username: string }).username).toBe('jade.test');

		await expectDenied(client().collection('users').authWithPassword('jade.test', NEW_PASSWORD));
		await client().collection('users').authWithPassword('jade.test', 'encore-un-autre-456');
	});

	// Dernier test du fichier : il bloque l'adresse IP des tests pour les routes d'activation.
	it('bloque une adresse IP après trop d’essais ratés', async () => {
		let status = 0;
		for (let i = 0; i < 25 && status !== 429; i++) {
			status = (await call('check', { code: 'ZZZZZZZZ' })).status;
		}
		expect(status).toBe(429);
	});
});

// ===========================================================================

describe('alertes automatiques (hooks serveur, section 7.3)', () => {
	/** Séance envoyée par Hugo comme le fait l'app : séance + exercices en un seul lot. */
	async function hugoSession(
		painAfter: number,
		itemPain: number,
		extra: Record<string, unknown> = {}
	): Promise<string> {
		const id = `test${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`
			.slice(0, 15)
			.padEnd(15, '0');
		const batch = hugo.createBatch();
		batch.collection('sessions').create({
			id,
			patient: ID.patientHugo,
			program: ID.programHugo,
			pain_before: 2,
			pain_after: painAfter,
			feeling: 'difficile',
			...extra
		});
		batch.collection('session_items').create({
			session: id,
			program_item: ID.itemHugo1,
			done: false,
			sets_done: 1,
			pain: itemPain
		});
		await batch.send();
		return id;
	}

	const hugoAlerts = () =>
		dominique.collection('alerts').getFullList({
			filter: `patient = "${ID.patientHugo}"`,
			sort: '-created'
		});

	const resetItem = () =>
		admin.collection('program_items').update(ID.itemHugo1, { status: 'actif', pause_reason: '' });

	it('le seed a signalé l’inactivité de Hugo, une seule fois', async () => {
		// (Filtre sur le message : un test plus haut crée aussi une alerte « Test : inactivité ».)
		const automatic = async () =>
			(await hugoAlerts()).filter(
				(a) => a.type === 'inactivite' && a.message.startsWith('Aucune séance')
			);
		const before = await automatic();
		expect(before).toHaveLength(1);
		expect(before[0].message).toContain('Aucune séance depuis 9 jours');
		const run = await admin.send('/api/kinesuivi/inactivity/check', { method: 'POST' });
		expect(run).toHaveProperty('created');
		expect(await automatic()).toHaveLength(1);
	});

	it('le seed a signalé la douleur en hausse de Rose', async () => {
		const rose = await camille.collection('alerts').getFullList({
			filter: `patient = "${ID.patientRose}" && type = "douleur_en_hausse"`
		});
		expect(rose.length).toBeGreaterThanOrEqual(1);
	});

	it('seul l’admin peut lancer le contrôle d’inactivité', async () => {
		await expectDenied(dominique.send('/api/kinesuivi/inactivity/check', { method: 'POST' }));
		const err = await client()
			.send('/api/kinesuivi/inactivity/check', { method: 'POST' })
			.catch((e: unknown) => e);
		expect([401, 403]).toContain((err as ClientResponseError).status);
	});

	it('douleur au seuil pendant un exercice : alerte au kiné + pause automatique', async () => {
		await hugoSession(3, 6);
		const [alert] = await hugoAlerts();
		expect(alert.type).toBe('douleur_elevee');
		expect(alert.program_item).toBe(ID.itemHugo1);
		expect(alert.message).toContain('6/10');
		expect(alert.read).toBe(false);
		const item = await dominique.collection('program_items').getOne(ID.itemHugo1);
		expect(item.status).toBe('en_pause');
		expect(item.pause_reason).toMatch(/^Douleur 6\/10 le \d{2}\/\d{2}$/);
		// Le patient voit la pause, mais jamais les alertes.
		expect((await hugo.collection('program_items').getOne(ID.itemHugo1)).status).toBe('en_pause');
		expect(await visibleIds(hugo, 'alerts')).toEqual([]);
		await resetItem();
	});

	it('séries, répétitions et charge ne sont jamais modifiées', async () => {
		const before = await admin.collection('program_items').getOne(ID.itemHugo1);
		await hugoSession(3, 9);
		const after = await admin.collection('program_items').getOne(ID.itemHugo1);
		for (const field of ['sets', 'reps', 'hold_seconds', 'rest_seconds', 'load', 'side']) {
			expect(after[field]).toEqual(before[field]);
		}
		await resetItem();
	});

	it('douleur après la séance élevée, sans exercice précis : alerte sans pause', async () => {
		await hugoSession(7, 1);
		const [alert] = await hugoAlerts();
		expect(alert.type).toBe('douleur_elevee');
		expect(alert.program_item).toBe('');
		expect(alert.message).toContain('7/10 après la séance');
		expect((await admin.collection('program_items').getOne(ID.itemHugo1)).status).toBe('actif');
	});

	it('pause automatique désactivée par le kiné : alerte seulement', async () => {
		await dominique.collection('programs').update(ID.programHugo, { auto_pause_on_pain: false });
		try {
			await hugoSession(2, 8);
			const [alert] = await hugoAlerts();
			expect(alert.type).toBe('douleur_elevee');
			expect(alert.message).not.toContain('pause');
			expect((await admin.collection('program_items').getOne(ID.itemHugo1)).status).toBe('actif');
		} finally {
			await dominique.collection('programs').update(ID.programHugo, { auto_pause_on_pain: true });
		}
	});

	it('pas d’alerte sous le seuil', async () => {
		const count = (await hugoAlerts()).length;
		await hugoSession(1, 1);
		expect(await hugoAlerts()).toHaveLength(count);
	});

	it('effort ressenti : aucune alerte tant que le kiné n’a pas fixé de seuil', async () => {
		const count = (await hugoAlerts()).length;
		await hugoSession(1, 1, { effort_rpe: '10', duration_minutes: 40 });
		expect(await hugoAlerts()).toHaveLength(count);
	});

	it('effort au seuil fixé par le kiné : alerte d’information, sans pause', async () => {
		await dominique.collection('programs').update(ID.programHugo, { effort_threshold: 7 });
		try {
			const count = (await hugoAlerts()).length;
			await hugoSession(1, 1, { effort_rpe: '6', duration_minutes: 30 });
			expect(await hugoAlerts()).toHaveLength(count);
			await hugoSession(1, 1, { effort_rpe: '8', duration_minutes: 30 });
			const [alert] = await hugoAlerts();
			expect(alert.type).toBe('effort_eleve');
			expect(alert.message).toMatch(
				/^Effort ressenti 8\/10 lors de la séance du \d{2}\/\d{2}, durée 30 min \(seuil fixé : 7\/10\)\.$/
			);
			expect((await admin.collection('program_items').getOne(ID.itemHugo1)).status).toBe('actif');
			expect(await visibleIds(hugo, 'alerts')).toEqual([]);
		} finally {
			await dominique.collection('programs').update(ID.programHugo, { effort_threshold: 0 });
		}
	});

	it('FC de fin au seuil fixé par le kiné (B11) : alerte d’information, sans pause', async () => {
		const count = (await hugoAlerts()).length;
		// Sans seuil : rien, même très haut.
		await hugoSession(1, 1, { heart_rate: 180 });
		expect(await hugoAlerts()).toHaveLength(count);
		await dominique
			.collection('programs')
			.update(ID.programHugo, { ask_heart_rate: true, hr_alert: 130 });
		try {
			await hugoSession(1, 1, { heart_rate: 129 });
			expect(await hugoAlerts()).toHaveLength(count);
			await hugoSession(1, 1, { heart_rate: 131, effort_rpe: '6' });
			const [alert] = await hugoAlerts();
			expect(alert.type).toBe('fc_elevee');
			expect(alert.message).toMatch(
				/^Fréquence cardiaque de fin 131\/min lors de la séance du \d{2}\/\d{2}, effort ressenti 6\/10 \(seuil fixé : 130\/min\)\.$/
			);
			expect((await admin.collection('program_items').getOne(ID.itemHugo1)).status).toBe('actif');
			expect(await visibleIds(hugo, 'alerts')).toEqual([]);
		} finally {
			await dominique
				.collection('programs')
				.update(ID.programHugo, { ask_heart_rate: false, hr_alert: 0 });
		}
	});

	it('essoufflement et saturation aux seuils du kiné (B12) : alertes d’information, sans pause', async () => {
		const count = (await hugoAlerts()).length;
		// Sans seuil : rien.
		await hugoSession(1, 1, { dyspnea: '9', spo2: 82 });
		expect(await hugoAlerts()).toHaveLength(count);
		await dominique.collection('programs').update(ID.programHugo, {
			ask_dyspnea: true,
			dyspnea_alert: 6,
			ask_spo2: true,
			spo2_alert: 88
		});
		try {
			await hugoSession(1, 1, { dyspnea: '5', spo2: 89 });
			expect(await hugoAlerts()).toHaveLength(count);
			await hugoSession(1, 1, { dyspnea: '6', spo2: 88 });
			const alerts = await hugoAlerts();
			expect(alerts).toHaveLength(count + 2);
			const types = alerts.slice(0, 2).map((a) => a.type);
			expect(types.sort()).toEqual(['essoufflement_eleve', 'saturation_basse']);
			const sat = alerts.find((a) => a.type === 'saturation_basse')!;
			expect(sat.message).toMatch(
				/^Saturation de fin 88 % le \d{2}\/\d{2}, essoufflement 6\/10 \(seuil fixé : 88 % ou moins\)\.$/
			);
			expect((await admin.collection('program_items').getOne(ID.itemHugo1)).status).toBe('actif');
			expect(await visibleIds(hugo, 'alerts')).toEqual([]);
		} finally {
			await dominique.collection('programs').update(ID.programHugo, {
				ask_dyspnea: false,
				dyspnea_alert: 0,
				ask_spo2: false,
				spo2_alert: 0
			});
		}
	});
});

describe('fréquence cardiaque de fin de séance (B11)', () => {
	const base = { patient: ID.patientLeo, program: ID.programLeo, pain_before: 2, pain_after: 2 };

	it('le patient note sa FC de fin ; son kiné la lit ; il ne peut pas la corriger après', async () => {
		const s = await leo.collection('sessions').create({ ...base, heart_rate: 112 });
		expect(s.heart_rate).toBe(112);
		expect((await camille.collection('sessions').getOne(s.id)).heart_rate).toBe(112);
		await expectDenied(leo.collection('sessions').update(s.id, { heart_rate: 90 }));
	});

	it('refuse une FC impossible', async () => {
		for (const bad of [251, -5, 112.5]) {
			await expectDenied(leo.collection('sessions').create({ ...base, heart_rate: bad }));
		}
	});

	it('seul le kiné du patient règle la FC (demande, fourchette, seuil)', async () => {
		const change = { ask_heart_rate: true, hr_target_min: 90, hr_target_max: 110, hr_alert: 120 };
		await expectDenied(leo.collection('programs').update(ID.programLeo, change));
		await expectDenied(dominique.collection('programs').update(ID.programLeo, change));
		await expectDenied(camille.collection('programs').update(ID.programLeo, { hr_alert: 300 }));
		const updated = await camille.collection('programs').update(ID.programLeo, change);
		expect(updated.hr_alert).toBe(120);
		await camille.collection('programs').update(ID.programLeo, {
			ask_heart_rate: false,
			hr_target_min: 0,
			hr_target_max: 0,
			hr_alert: 0
		});
	});
});

describe('essoufflement et saturation de fin de séance (B12)', () => {
	const base = { patient: ID.patientLeo, program: ID.programLeo, pain_before: 2, pain_after: 2 };

	it('le patient les note ; son kiné les lit ; il ne peut pas les corriger après', async () => {
		const s = await leo.collection('sessions').create({ ...base, dyspnea: '3', spo2: 94 });
		expect([s.dyspnea, s.spo2]).toEqual(['3', 94]);
		const seen = await camille.collection('sessions').getOne(s.id);
		expect([seen.dyspnea, seen.spo2]).toEqual(['3', 94]);
		await expectDenied(leo.collection('sessions').update(s.id, { spo2: 99 }));
	});

	it('refuse des valeurs impossibles', async () => {
		for (const bad of [{ spo2: 101 }, { spo2: 93.5 }, { dyspnea: '11' }, { dyspnea: '2.5' }]) {
			await expectDenied(leo.collection('sessions').create({ ...base, ...bad }));
		}
	});

	it('seul le kiné du patient règle les demandes et les seuils', async () => {
		const change = { ask_dyspnea: true, dyspnea_alert: 5, ask_spo2: true, spo2_alert: 90 };
		await expectDenied(leo.collection('programs').update(ID.programLeo, change));
		await expectDenied(dominique.collection('programs').update(ID.programLeo, change));
		await expectDenied(camille.collection('programs').update(ID.programLeo, { spo2_alert: 100 }));
		await expectDenied(camille.collection('programs').update(ID.programLeo, { dyspnea_alert: 11 }));
		const updated = await camille.collection('programs').update(ID.programLeo, change);
		expect([updated.dyspnea_alert, updated.spo2_alert]).toEqual([5, 90]);
		await camille.collection('programs').update(ID.programLeo, {
			ask_dyspnea: false,
			dyspnea_alert: 0,
			ask_spo2: false,
			spo2_alert: 0
		});
	});
});

describe('consigne de sécurité du kiné (A14)', () => {
	it('écrite par le kiné du patient seulement, lue par le patient, 300 caractères au plus', async () => {
		const note = 'Arrête et appelle-moi si tu as mal à la poitrine (test).';
		await expectDenied(leo.collection('programs').update(ID.programLeo, { safety_note: 'x' }));
		await expectDenied(
			dominique.collection('programs').update(ID.programLeo, { safety_note: 'x' })
		);
		await expectDenied(
			camille.collection('programs').update(ID.programLeo, { safety_note: 'x'.repeat(301) })
		);
		await camille.collection('programs').update(ID.programLeo, { safety_note: note });
		try {
			expect((await leo.collection('programs').getOne(ID.programLeo)).safety_note).toBe(note);
		} finally {
			await camille.collection('programs').update(ID.programLeo, { safety_note: '' });
		}
	});
});

describe('effort perçu et durée de séance (B5)', () => {
	const base = { patient: ID.patientLeo, program: ID.programLeo, pain_before: 2, pain_after: 2 };

	it('le patient enregistre son effort (0 compris) et la durée de sa séance', async () => {
		const s = await leo
			.collection('sessions')
			.create({ ...base, effort_rpe: '0', duration_minutes: 25 });
		expect(s.effort_rpe).toBe('0');
		expect(s.duration_minutes).toBe(25);
		const kineView = await camille.collection('sessions').getOne(s.id);
		expect(kineView.effort_rpe).toBe('0');
	});

	it('une séance sans effort ni durée (ancienne version de l’app) reste acceptée', async () => {
		const s = await leo.collection('sessions').create(base);
		expect(s.effort_rpe).toBe('');
		expect(s.duration_minutes).toBe(0);
	});

	it('refuse un effort hors échelle ou une durée impossible', async () => {
		for (const bad of [
			{ effort_rpe: '11' },
			{ effort_rpe: '5.5' },
			{ duration_minutes: 601 },
			{ duration_minutes: -5 },
			{ duration_minutes: 12.5 }
		]) {
			await expectDenied(leo.collection('sessions').create({ ...base, ...bad }));
		}
	});

	it('ne peut pas corriger son effort après coup', async () => {
		const s = await leo.collection('sessions').create({ ...base, effort_rpe: '9' });
		await expectDenied(leo.collection('sessions').update(s.id, { effort_rpe: '3' }));
	});

	it('seul le kiné du patient fixe le seuil d’effort (0 à 10)', async () => {
		await expectDenied(leo.collection('programs').update(ID.programLeo, { effort_threshold: 1 }));
		await expectDenied(
			dominique.collection('programs').update(ID.programLeo, { effort_threshold: 1 })
		);
		await expectDenied(
			camille.collection('programs').update(ID.programLeo, { effort_threshold: 11 })
		);
		const before = (await camille.collection('programs').getOne(ID.programLeo)).effort_threshold;
		const updated = await camille
			.collection('programs')
			.update(ID.programLeo, { effort_threshold: 8 });
		expect(updated.effort_threshold).toBe(8);
		await camille.collection('programs').update(ID.programLeo, { effort_threshold: before });
	});

	it('le seed a renseigné l’effort et fixé un seuil pour Léo', async () => {
		const program = await camille.collection('programs').getOne(ID.programLeo);
		expect(program.effort_threshold).toBe(7);
		const withEffort = await camille.collection('sessions').getFullList({
			filter: `program = "${ID.programLeo}" && effort_rpe != ""`
		});
		expect(withEffort.length).toBeGreaterThanOrEqual(4);
	});
});

describe('pause de programme datée (B10)', () => {
	// Jour du calendrier local ± n jours, au format date PocketBase (comme l'éditeur du kiné).
	const dayPb = (offset: number) => {
		const d = new Date();
		d.setDate(d.getDate() + offset);
		const day = [
			d.getFullYear(),
			String(d.getMonth() + 1).padStart(2, '0'),
			String(d.getDate()).padStart(2, '0')
		].join('-');
		return `${day} 00:00:00.000Z`;
	};
	const pause = { pause_start: dayPb(-1), pause_end: dayPb(1), pause_note: 'Repos (test)' };
	const noPause = { pause_start: '', pause_end: '', pause_note: '' };

	it('le seed montre une pause en cours sur le programme de Rose', async () => {
		const rose = await camille.collection('programs').getOne(ID.programRose);
		expect(rose.pause_start).not.toBe('');
		expect(rose.pause_note).toContain('consultation');
	});

	it('seul le kiné du programme pose la pause ; le patient la lit', async () => {
		await expectDenied(leo.collection('programs').update(ID.programLeo, pause));
		await expectDenied(dominique.collection('programs').update(ID.programLeo, pause));
		const saved = await camille.collection('programs').update(ID.programLeo, pause);
		expect(saved.pause_note).toBe('Repos (test)');
		const seen = await leo.collection('programs').getOne(ID.programLeo);
		expect(seen.pause_start).toBe(pause.pause_start);
		expect(seen.pause_end).toBe(pause.pause_end);
		await camille.collection('programs').update(ID.programLeo, noPause);
	});

	it('message au patient limité à 200 caractères', async () => {
		await expectDenied(
			camille
				.collection('programs')
				.update(ID.programLeo, { ...pause, pause_note: 'x'.repeat(201) })
		);
	});

	describe('contrôle d’inactivité (Jade : programme commencé il y a 21 jours, aucune séance)', () => {
		const automatic = async () =>
			(
				await admin.collection('alerts').getFullList({
					filter: `patient = "${ID.patientJade}" && type = "inactivite"`
				})
			).filter((a) => a.message.startsWith('Aucune séance'));
		const check = () => admin.send('/api/kinesuivi/inactivity/check', { method: 'POST' });

		it('point de départ : aucune séance, seuil de 4 jours (sinon ces tests ne prouvent rien)', async () => {
			const sessions = await admin
				.collection('sessions')
				.getFullList({ filter: `patient = "${ID.patientJade}"` });
			expect(sessions).toHaveLength(0);
			const program = await admin.collection('programs').getOne(ID.programJade);
			expect(program.active).toBe(true);
			expect(program.inactivity_days_alert).toBe(4);
			for (const a of await automatic()) await admin.collection('alerts').delete(a.id);
		});

		it('pause en cours : aucune alerte', async () => {
			await dominique.collection('programs').update(ID.programJade, pause);
			await check();
			expect(await automatic()).toHaveLength(0);
		});

		it('pause finie hier : le décompte repart de la fin de pause, pas encore d’alerte', async () => {
			await dominique
				.collection('programs')
				.update(ID.programJade, { pause_start: dayPb(-8), pause_end: dayPb(-1) });
			await check();
			expect(await automatic()).toHaveLength(0);
		});

		it('pause finie il y a 5 jours : alerte qui le dit', async () => {
			await dominique
				.collection('programs')
				.update(ID.programJade, { pause_start: dayPb(-10), pause_end: dayPb(-6) });
			await check();
			const alerts = await automatic();
			expect(alerts).toHaveLength(1);
			expect(alerts[0].message).toMatch(/^Aucune séance depuis la fin de la pause, il y a 5 jours/);
			await admin.collection('alerts').delete(alerts[0].id);
		});

		it('sans pause : alerte depuis le début du programme (état du seed rétabli)', async () => {
			await dominique.collection('programs').update(ID.programJade, noPause);
			await check();
			const alerts = await automatic();
			expect(alerts).toHaveLength(1);
			expect(alerts[0].message).toContain('depuis le début du programme');
		});
	});
});

describe('vue de départ de l’animation (A3)', () => {
	it('le seed fixe le profil pour l’élévation de jambe tendue', async () => {
		const ex = await leo.collection('exercises').getOne(ID.exercise(3));
		expect(ex.default_view).toBe('side');
	});

	it('le kiné la choisit ; le patient la lit mais ne la change pas', async () => {
		const id = ID.exercise(2);
		await expectDenied(leo.collection('exercises').update(id, { default_view: 'front' }));
		const saved = await camille.collection('exercises').update(id, { default_view: 'front' });
		expect(saved.default_view).toBe('front');
		expect((await leo.collection('exercises').getOne(id)).default_view).toBe('front');
		await camille.collection('exercises').update(id, { default_view: 'side' });
	});

	it('refuse une vue inconnue', async () => {
		await expectDenied(
			camille.collection('exercises').update(ID.exercise(2), { default_view: 'dessus' })
		);
	});
});
