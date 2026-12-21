/**
 * Couverture des règles d'accès (tâche A7) : pour CHAQUE collection et CHAQUE action (liste,
 * lecture, création, modification, suppression), au moins un cas autorisé et un cas refusé.
 * Quand la règle est `null` (action réservée à l'admin ou au serveur), le cas « autorisé » est
 * celui de l'admin (superuser) : il vérifie que la règle n'est pas ouverte par erreur aux autres.
 *
 * Les tests détaillés (champs protégés, expand, filtres…) restent dans rules.test.ts ; ici, une
 * grille systématique, lisible d'un coup d'œil, qui laisse la base comme elle l'a trouvée.
 * Tableau récapitulatif : docs/JOURNAL.md (17/12/2026, tâche A7).
 */
import PocketBase, { ClientResponseError } from 'pocketbase';
import { beforeAll, describe, expect, inject, it } from 'vitest';
import { DEMO_PASSWORD, EMAIL, ID, SUPERUSER } from './fixtures.ts';

const url = inject('pbUrl');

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

async function expectDenied(promise: Promise<unknown>): Promise<void> {
	const err = await promise.then(
		() => null,
		(e: unknown) => e
	);
	expect(err, 'la requête aurait dû être refusée').toBeInstanceOf(ClientResponseError);
	expect([400, 403, 404]).toContain((err as ClientResponseError).status);
}

/** Liste : l'enregistrement est-il visible ? (une règle de liste filtre, elle ne refuse pas) */
async function listed(pb: PocketBase, collection: string, id: string): Promise<boolean> {
	const found = await pb.collection(collection).getList(1, 1, { filter: `id = "${id}"` });
	return found.items.length === 1;
}

let admin: PocketBase;
let camille: PocketBase; // kiné de Léo et Rose
let dominique: PocketBase; // kiné de Hugo et Jade
let leo: PocketBase;
let hugo: PocketBase;

beforeAll(async () => {
	admin = client();
	await admin.collection('_superusers').authWithPassword(SUPERUSER.email, SUPERUSER.password);
	[camille, dominique, leo, hugo] = await Promise.all([
		login(EMAIL.kine1),
		login(EMAIL.kine2),
		login(EMAIL.leo),
		login(EMAIL.hugo)
	]);
});

describe('users', () => {
	it('liste / lecture : son compte et celui de son kiné ; pas un autre kiné', async () => {
		expect(await listed(leo, 'users', ID.kine1)).toBe(true);
		expect(await listed(leo, 'users', ID.kine2)).toBe(false);
		expect((await leo.collection('users').getOne(ID.kine1)).id).toBe(ID.kine1);
		await expectDenied(leo.collection('users').getOne(ID.kine2));
	});

	it('création : personne (route d’activation seulement), sauf l’admin', async () => {
		const data = {
			email: 'cree.par.test@exemple.test',
			name: 'Compte de la grille',
			password: 'mot-de-passe-123',
			passwordConfirm: 'mot-de-passe-123',
			role: 'patient'
		};
		await expectDenied(client().collection('users').create(data));
		await expectDenied(camille.collection('users').create(data));
		const created = await admin.collection('users').create(data);
		await admin.collection('users').delete(created.id);
	});

	it('modification : son propre compte seulement', async () => {
		const me = await leo.collection('users').getOne(ID.userLeo);
		await leo.collection('users').update(ID.userLeo, { name: me.name });
		await expectDenied(leo.collection('users').update(ID.kine1, { name: 'x' }));
	});

	it('suppression : personne, sauf l’admin', async () => {
		await expectDenied(leo.collection('users').delete(ID.userLeo));
		await expectDenied(camille.collection('users').delete(ID.userLeo));
		const temp = await admin.collection('users').create({
			email: 'a.supprimer@exemple.test',
			name: 'Compte à supprimer',
			password: 'mot-de-passe-123',
			passwordConfirm: 'mot-de-passe-123',
			role: 'patient'
		});
		await admin.collection('users').delete(temp.id);
	});
});

describe('patients', () => {
	it('liste / lecture : son kiné et lui-même ; pas un autre kiné', async () => {
		expect(await listed(camille, 'patients', ID.patientLeo)).toBe(true);
		expect(await listed(dominique, 'patients', ID.patientLeo)).toBe(false);
		await leo.collection('patients').getOne(ID.patientLeo);
		await expectDenied(dominique.collection('patients').getOne(ID.patientLeo));
	});

	it('création, modification, suppression : le kiné pour ses patients seulement', async () => {
		const p = await camille
			.collection('patients')
			.create({ kine: ID.kine1, first_name: 'Grille', last_name: 'Test' });
		await expectDenied(
			dominique.collection('patients').create({ kine: ID.kine1, first_name: 'X', last_name: 'Y' })
		);
		await camille.collection('patients').update(p.id, { reason: 'motif' });
		await expectDenied(dominique.collection('patients').update(p.id, { reason: 'x' }));
		await expectDenied(leo.collection('patients').update(ID.patientLeo, { reason: 'x' }));
		await expectDenied(dominique.collection('patients').delete(p.id));
		await expectDenied(leo.collection('patients').delete(ID.patientLeo));
		await camille.collection('patients').delete(p.id);
	});
});

describe('patient_notes', () => {
	it('liste / lecture : le kiné auteur seulement (ni le patient, ni un autre kiné)', async () => {
		expect(await listed(camille, 'patient_notes', ID.noteLeo)).toBe(true);
		expect(await listed(dominique, 'patient_notes', ID.noteLeo)).toBe(false);
		await camille.collection('patient_notes').getOne(ID.noteLeo);
		await expectDenied(leo.collection('patient_notes').getOne(ID.noteLeo));
	});

	it('création, modification, suppression : le kiné, sur ses patients', async () => {
		const note = await camille
			.collection('patient_notes')
			.create({ patient: ID.patientLeo, kine: ID.kine1, text: 'note de grille' });
		await expectDenied(
			dominique
				.collection('patient_notes')
				.create({ patient: ID.patientLeo, kine: ID.kine2, text: 'x' })
		);
		await camille.collection('patient_notes').update(note.id, { text: 'modifiée' });
		await expectDenied(dominique.collection('patient_notes').update(note.id, { text: 'x' }));
		await expectDenied(dominique.collection('patient_notes').delete(note.id));
		await camille.collection('patient_notes').delete(note.id);
	});
});

describe('invitations', () => {
	it('liste / lecture : le kiné de la patiente seulement', async () => {
		expect(await listed(dominique, 'invitations', ID.invitationJade)).toBe(true);
		expect(await listed(camille, 'invitations', ID.invitationJade)).toBe(false);
		await dominique.collection('invitations').getOne(ID.invitationJade);
		await expectDenied(hugo.collection('invitations').getOne(ID.invitationJade));
	});

	it('création et suppression : le kiné ; modification : personne (sauf l’admin)', async () => {
		const inv = await dominique
			.collection('invitations')
			.create({ patient: ID.patientJade, expires_at: '2099-01-01 00:00:00.000Z' });
		await expectDenied(
			camille
				.collection('invitations')
				.create({ patient: ID.patientJade, expires_at: '2099-01-01 00:00:00.000Z' })
		);
		await expectDenied(
			dominique.collection('invitations').update(inv.id, { expires_at: '2099-02-01' })
		);
		await admin
			.collection('invitations')
			.update(inv.id, { expires_at: '2099-02-01 00:00:00.000Z' });
		await expectDenied(camille.collection('invitations').delete(inv.id));
		await dominique.collection('invitations').delete(inv.id);
	});
});

describe('exercises', () => {
	it('liste / lecture : exercices validés ou du programme pour le patient, tout pour le kiné', async () => {
		expect(await listed(leo, 'exercises', ID.exercise(2))).toBe(true); // de son programme
		expect(await listed(leo, 'exercises', ID.exercise(5))).toBe(false); // à valider, hors programme
		await camille.collection('exercises').getOne(ID.exercise(5));
		await expectDenied(leo.collection('exercises').getOne(ID.exercise(5)));
	});

	it('création et modification : les kinés ; suppression : l’admin seulement', async () => {
		const ex = await camille.collection('exercises').create({
			slug: 'grille-de-couverture',
			title: 'Exercice de la grille',
			body_areas: ['genou'],
			type: 'mobilite',
			level: 1,
			status: 'brouillon',
			author: ID.kine1
		});
		await expectDenied(
			leo.collection('exercises').create({
				slug: 'grille-patient',
				title: 'x',
				body_areas: ['genou'],
				type: 'mobilite',
				level: 1,
				status: 'brouillon',
				author: ID.userLeo
			})
		);
		await dominique.collection('exercises').update(ex.id, { title: 'Exercice de la grille (bis)' });
		await expectDenied(leo.collection('exercises').update(ex.id, { title: 'x' }));
		await expectDenied(camille.collection('exercises').delete(ex.id));
		await admin.collection('exercises').delete(ex.id);
	});
});

describe('exercise_dosages', () => {
	it('liste / lecture / création / modification : kinés seulement ; suppression : admin', async () => {
		expect(await listed(camille, 'exercise_dosages', ID.dosage(1))).toBe(true);
		expect(await listed(leo, 'exercise_dosages', ID.dosage(2))).toBe(false);
		await camille.collection('exercise_dosages').getOne(ID.dosage(1));
		await expectDenied(leo.collection('exercise_dosages').getOne(ID.dosage(2)));

		const ex = await camille.collection('exercises').create({
			slug: 'grille-dosage',
			title: 'Exercice pour repère',
			body_areas: ['genou'],
			type: 'mobilite',
			level: 1,
			status: 'brouillon',
			author: ID.kine1
		});
		await expectDenied(
			leo.collection('exercise_dosages').create({ exercise: ex.id, dosage_reference: 'x' })
		);
		const dosage = await camille
			.collection('exercise_dosages')
			.create({ exercise: ex.id, dosage_reference: '2 × 10' });
		await camille.collection('exercise_dosages').update(dosage.id, { dosage_reference: '3 × 10' });
		await expectDenied(
			leo.collection('exercise_dosages').update(dosage.id, { dosage_reference: 'x' })
		);
		await expectDenied(camille.collection('exercise_dosages').delete(dosage.id));
		await admin.collection('exercise_dosages').delete(dosage.id);
		await admin.collection('exercises').delete(ex.id);
	});
});

describe('programs', () => {
	it('liste / lecture : le patient et son kiné ; pas un autre patient', async () => {
		expect(await listed(leo, 'programs', ID.programLeo)).toBe(true);
		expect(await listed(hugo, 'programs', ID.programLeo)).toBe(false);
		await camille.collection('programs').getOne(ID.programLeo);
		await expectDenied(hugo.collection('programs').getOne(ID.programLeo));
	});

	it('création, modification, suppression : le kiné du patient seulement', async () => {
		const data = {
			patient: ID.patientLeo,
			kine: ID.kine1,
			title: 'Programme de la grille',
			start_date: '2026-12-01 00:00:00.000Z',
			sessions_per_week: 2,
			active: false
		};
		const prog = await camille.collection('programs').create(data);
		await expectDenied(dominique.collection('programs').create({ ...data, kine: ID.kine2 }));
		await camille.collection('programs').update(prog.id, { sessions_per_week: 3 });
		await expectDenied(leo.collection('programs').update(prog.id, { sessions_per_week: 1 }));
		await expectDenied(dominique.collection('programs').delete(prog.id));
		await expectDenied(leo.collection('programs').delete(prog.id));
		await camille.collection('programs').delete(prog.id);
	});
});

describe('program_items', () => {
	it('liste / lecture : le patient et son kiné ; pas un autre patient', async () => {
		expect(await listed(leo, 'program_items', ID.itemLeo1)).toBe(true);
		expect(await listed(hugo, 'program_items', ID.itemLeo1)).toBe(false);
		await camille.collection('program_items').getOne(ID.itemLeo1);
		await expectDenied(dominique.collection('program_items').getOne(ID.itemLeo1));
	});

	it('création, modification, suppression : le kiné du programme seulement', async () => {
		const data = {
			program: ID.programLeo,
			exercise: ID.exercise(2),
			order: 99,
			sets: 1,
			reps: 5,
			side: 'les_deux',
			status: 'en_pause',
			pause_reason: 'grille de test'
		};
		const item = await camille.collection('program_items').create(data);
		await expectDenied(dominique.collection('program_items').create(data));
		await expectDenied(leo.collection('program_items').create(data));
		await camille.collection('program_items').update(item.id, { sets: 2 });
		await expectDenied(leo.collection('program_items').update(item.id, { sets: 3 }));
		await expectDenied(dominique.collection('program_items').delete(item.id));
		await camille.collection('program_items').delete(item.id);
	});
});

describe('sessions et session_items', () => {
	let sessionId = '';

	it('création : le patient, pour lui-même ; pas pour un autre', async () => {
		const s = await leo.collection('sessions').create({
			patient: ID.patientLeo,
			program: ID.programLeo,
			pain_before: 1,
			pain_after: 1
		});
		sessionId = s.id;
		await expectDenied(
			hugo.collection('sessions').create({ patient: ID.patientLeo, program: ID.programLeo })
		);
		await expectDenied(
			camille.collection('sessions').create({ patient: ID.patientLeo, program: ID.programLeo })
		);
		await leo
			.collection('session_items')
			.create({ session: sessionId, program_item: ID.itemLeo1, done: true, sets_done: 1 });
		await expectDenied(
			hugo
				.collection('session_items')
				.create({ session: sessionId, program_item: ID.itemLeo1, done: true })
		);
	});

	it('liste / lecture : le patient et son kiné ; pas un autre kiné', async () => {
		expect(await listed(camille, 'sessions', sessionId)).toBe(true);
		expect(await listed(dominique, 'sessions', sessionId)).toBe(false);
		await leo.collection('sessions').getOne(sessionId);
		await expectDenied(dominique.collection('sessions').getOne(sessionId));
		const [item] = await camille
			.collection('session_items')
			.getFullList({ filter: `session = "${sessionId}"` });
		expect(item).toBeDefined();
		expect(await listed(dominique, 'session_items', item.id)).toBe(false);
		await leo.collection('session_items').getOne(item.id);
		await expectDenied(hugo.collection('session_items').getOne(item.id));
	});

	it('modification et suppression : personne, sauf l’admin (une séance ne se réécrit pas)', async () => {
		const [item] = await admin
			.collection('session_items')
			.getFullList({ filter: `session = "${sessionId}"` });
		for (const pb of [leo, camille]) {
			await expectDenied(pb.collection('sessions').update(sessionId, { comment: 'x' }));
			await expectDenied(pb.collection('sessions').delete(sessionId));
			await expectDenied(pb.collection('session_items').update(item.id, { sets_done: 0 }));
			await expectDenied(pb.collection('session_items').delete(item.id));
		}
		await admin.collection('session_items').update(item.id, { sets_done: 2 });
		await admin.collection('sessions').delete(sessionId); // supprime aussi ses exercices
	});
});

describe('alerts', () => {
	let alertId = '';

	it('création : le serveur seulement (hooks ; l’admin ici), jamais un kiné ou un patient', async () => {
		const data = {
			patient: ID.patientLeo,
			kine: ID.kine1,
			type: 'inactivite',
			message: 'Alerte de la grille'
		};
		await expectDenied(camille.collection('alerts').create(data));
		await expectDenied(leo.collection('alerts').create(data));
		alertId = (await admin.collection('alerts').create(data)).id;
	});

	it('liste / lecture : le kiné destinataire seulement (jamais le patient)', async () => {
		expect(await listed(camille, 'alerts', alertId)).toBe(true);
		expect(await listed(leo, 'alerts', alertId)).toBe(false);
		await camille.collection('alerts').getOne(alertId);
		await expectDenied(dominique.collection('alerts').getOne(alertId));
	});

	it('modification : le kiné, champ « lu » seulement ; suppression : l’admin seulement', async () => {
		await camille.collection('alerts').update(alertId, { read: true });
		await expectDenied(camille.collection('alerts').update(alertId, { message: 'x' }));
		await expectDenied(leo.collection('alerts').update(alertId, { read: false }));
		await expectDenied(camille.collection('alerts').delete(alertId));
		await admin.collection('alerts').delete(alertId);
	});
});

describe('daily_activities (activité au quotidien, B6)', () => {
	const today = (() => {
		const d = new Date();
		return [
			d.getFullYear(),
			String(d.getMonth() + 1).padStart(2, '0'),
			String(d.getDate()).padStart(2, '0')
		].join('-');
	})();
	let entryId = '';

	it('le seed a noté des marches pour Léo, visibles par Léo et Camille seulement', async () => {
		const mine = await leo.collection('daily_activities').getFullList();
		expect(mine.length).toBeGreaterThanOrEqual(5);
		expect(mine.every((a) => a.patient === ID.patientLeo)).toBe(true);
		const id = mine[0].id;
		expect(await listed(camille, 'daily_activities', id)).toBe(true);
		expect(await listed(dominique, 'daily_activities', id)).toBe(false);
		expect(await listed(hugo, 'daily_activities', id)).toBe(false);
		await camille.collection('daily_activities').getOne(id);
		await expectDenied(hugo.collection('daily_activities').getOne(id));
		await expectDenied(dominique.collection('daily_activities').getOne(id));
	});

	it('création : le patient pour lui-même ; ni pour un autre, ni par le kiné', async () => {
		const data = { patient: ID.patientLeo, day: today, kind: 'velo', minutes: 20 };
		await expectDenied(hugo.collection('daily_activities').create(data));
		await expectDenied(camille.collection('daily_activities').create(data));
		entryId = (await leo.collection('daily_activities').create(data)).id;
		// Une seule ligne par jour et par activité.
		await expectDenied(leo.collection('daily_activities').create(data));
	});

	it('jour refusé s’il est à venir ou trop ancien ; minutes entre 1 et 600', async () => {
		const base = { patient: ID.patientLeo, kind: 'autre', minutes: 10 };
		await expectDenied(leo.collection('daily_activities').create({ ...base, day: '2099-01-01' }));
		await expectDenied(leo.collection('daily_activities').create({ ...base, day: '2020-01-01' }));
		await expectDenied(leo.collection('daily_activities').create({ ...base, day: '17/12/2026' }));
		await expectDenied(
			leo.collection('daily_activities').create({ ...base, day: today, minutes: 601 })
		);
		await expectDenied(
			leo.collection('daily_activities').create({ ...base, day: today, minutes: 0 })
		);
	});

	it('modification : le patient corrige ses minutes, sans changer le jour ni l’activité', async () => {
		const updated = await leo.collection('daily_activities').update(entryId, { minutes: 35 });
		expect(updated.minutes).toBe(35);
		await expectDenied(leo.collection('daily_activities').update(entryId, { kind: 'marche' }));
		await expectDenied(leo.collection('daily_activities').update(entryId, { day: '2026-01-01' }));
		await expectDenied(camille.collection('daily_activities').update(entryId, { minutes: 1 }));
		await expectDenied(hugo.collection('daily_activities').update(entryId, { minutes: 1 }));
	});

	it('suppression : le patient seulement', async () => {
		await expectDenied(camille.collection('daily_activities').delete(entryId));
		await expectDenied(hugo.collection('daily_activities').delete(entryId));
		await leo.collection('daily_activities').delete(entryId);
	});

	it('objectif hebdomadaire : fixé par le kiné du patient seulement', async () => {
		const program = await leo.collection('programs').getOne(ID.programLeo);
		expect(program.activity_goal_minutes).toBe(150);
		await expectDenied(
			leo.collection('programs').update(ID.programLeo, { activity_goal_minutes: 10 })
		);
		await expectDenied(
			dominique.collection('programs').update(ID.programLeo, { activity_goal_minutes: 10 })
		);
		await camille.collection('programs').update(ID.programLeo, { activity_goal_minutes: 120 });
		await camille.collection('programs').update(ID.programLeo, { activity_goal_minutes: 150 });
	});
});

describe('assessments (mesures de suivi, A8)', () => {
	const today = (() => {
		const d = new Date();
		return [
			d.getFullYear(),
			String(d.getMonth() + 1).padStart(2, '0'),
			String(d.getDate()).padStart(2, '0')
		].join('-');
	})();
	const leoTest = ID.assessment(1);
	const hugoTest = ID.assessment(8);
	let createdId = '';

	it('liste / lecture : le patient les siennes, son kiné ; pas un autre patient ni un autre kiné', async () => {
		const mine = await leo.collection('assessments').getFullList();
		expect(mine.length).toBe(5);
		expect(mine.every((a) => a.patient === ID.patientLeo)).toBe(true);
		expect(await listed(camille, 'assessments', leoTest)).toBe(true);
		expect(await listed(dominique, 'assessments', leoTest)).toBe(false);
		expect(await listed(hugo, 'assessments', leoTest)).toBe(false);
		await camille.collection('assessments').getOne(leoTest);
		await expectDenied(dominique.collection('assessments').getOne(leoTest));
		await expectDenied(hugo.collection('assessments').getOne(leoTest));
		await expectDenied(leo.collection('assessments').getOne(hugoTest));
	});

	it('création : le kiné du patient, en son nom ; ni le patient, ni un autre kiné', async () => {
		const data = {
			patient: ID.patientLeo,
			kine: ID.kine1,
			test: 'tug',
			day: today,
			value: 11.2,
			note: 'grille A8'
		};
		await expectDenied(leo.collection('assessments').create(data));
		await expectDenied(dominique.collection('assessments').create(data));
		await expectDenied(dominique.collection('assessments').create({ ...data, kine: ID.kine2 }));
		// Camille ne peut pas signer au nom d'un autre kiné.
		await expectDenied(camille.collection('assessments').create({ ...data, kine: ID.kine2 }));
		await expectDenied(camille.collection('assessments').create({ ...data, test: 'inconnu' }));
		await expectDenied(camille.collection('assessments').create({ ...data, day: '17/12/2026' }));
		createdId = (await camille.collection('assessments').create(data)).id;
	});

	it('modification : le kiné corrige la valeur, sans changer de patient ; personne d’autre', async () => {
		const updated = await camille.collection('assessments').update(createdId, { value: 10.8 });
		expect(updated.value).toBe(10.8);
		await expectDenied(
			camille.collection('assessments').update(createdId, { patient: ID.patientRose })
		);
		await expectDenied(camille.collection('assessments').update(createdId, { kine: ID.kine2 }));
		await expectDenied(leo.collection('assessments').update(createdId, { value: 5 }));
		await expectDenied(dominique.collection('assessments').update(createdId, { value: 5 }));
	});

	it('conditions de passation (tests de terrain) : le kiné les note, le patient les lit sans les changer', async () => {
		const conditions = {
			aid: 'deambulateur',
			stops: '0',
			track_m: 30,
			oxygen_lpm: 2.5,
			spo2: 91,
			dyspnea: '4'
		};
		await camille.collection('assessments').update(createdId, conditions);
		const read = await leo.collection('assessments').getOne(createdId);
		expect(read).toMatchObject(conditions);
		await expectDenied(leo.collection('assessments').update(createdId, { aid: 'aucune' }));
		await expectDenied(dominique.collection('assessments').update(createdId, { spo2: 99 }));
		// Valeurs hors liste ou hors bornes refusées par le schéma.
		await expectDenied(camille.collection('assessments').update(createdId, { aid: 'fauteuil' }));
		await expectDenied(camille.collection('assessments').update(createdId, { stops: '11' }));
		await expectDenied(camille.collection('assessments').update(createdId, { spo2: 101 }));
		await expectDenied(camille.collection('assessments').update(createdId, { track_m: 30.5 }));
	});

	it('suppression : le kiné du patient seulement', async () => {
		await expectDenied(leo.collection('assessments').delete(createdId));
		await expectDenied(dominique.collection('assessments').delete(createdId));
		await camille.collection('assessments').delete(createdId);
	});
});

describe('item_stages (paliers de progression, B7)', () => {
	const due = ID.stage(1); // Léo, élévation jambe tendue, prêt depuis hier
	let createdId = '';
	const data = {
		item: ID.itemLeo1,
		due_day: '2099-01-05',
		sets: 4,
		reps: 10,
		rest_seconds: 45,
		note: 'grille B7'
	};

	it('liste / lecture : le kiné du programme seulement ; ni le patient, ni un autre kiné', async () => {
		expect(await listed(camille, 'item_stages', due)).toBe(true);
		expect(await listed(dominique, 'item_stages', due)).toBe(false);
		expect(await listed(leo, 'item_stages', due)).toBe(false);
		expect(await leo.collection('item_stages').getFullList()).toEqual([]);
		await camille.collection('item_stages').getOne(due);
		await expectDenied(dominique.collection('item_stages').getOne(due));
		await expectDenied(leo.collection('item_stages').getOne(due));
		await expectDenied(client().collection('item_stages').getOne(due));
	});

	it('création : le kiné du programme ; ni le patient, ni un autre kiné, ni une date mal écrite', async () => {
		await expectDenied(leo.collection('item_stages').create(data));
		await expectDenied(dominique.collection('item_stages').create(data));
		await expectDenied(
			camille.collection('item_stages').create({ ...data, due_day: '05/01/2099' })
		);
		await expectDenied(camille.collection('item_stages').create({ ...data, sets: 0 }));
		createdId = (await camille.collection('item_stages').create(data)).id;
	});

	it('modification : le kiné change la date ou le dosage, jamais l’exercice ; personne d’autre', async () => {
		const updated = await camille.collection('item_stages').update(createdId, { reps: 12 });
		expect(updated.reps).toBe(12);
		await expectDenied(camille.collection('item_stages').update(createdId, { item: ID.itemRose1 }));
		await expectDenied(leo.collection('item_stages').update(createdId, { reps: 50 }));
		await expectDenied(dominique.collection('item_stages').update(createdId, { reps: 50 }));
	});

	it('palier d’un fractionné (D15) : durées enregistrées, bornées, invisibles pour le patient', async () => {
		const frac = await camille.collection('item_stages').update(createdId, {
			work_seconds: 150,
			warmup_minutes: 5,
			cooldown_minutes: 3
		});
		expect([frac.work_seconds, frac.warmup_minutes, frac.cooldown_minutes]).toEqual([150, 5, 3]);
		await expectDenied(camille.collection('item_stages').update(createdId, { work_seconds: 4000 }));
		await expectDenied(camille.collection('item_stages').update(createdId, { warmup_minutes: 61 }));
		await expectDenied(leo.collection('item_stages').update(createdId, { work_seconds: 600 }));
		await expectDenied(leo.collection('item_stages').getOne(ID.stageLeoInterval));
		const seeded = await camille.collection('item_stages').getOne(ID.stageLeoInterval);
		expect(seeded.item).toBe(ID.itemLeoInterval);
		expect(seeded.work_seconds).toBe(150);
	});

	it('suppression : le kiné du programme seulement', async () => {
		await expectDenied(leo.collection('item_stages').delete(createdId));
		await expectDenied(dominique.collection('item_stages').delete(createdId));
		await camille.collection('item_stages').delete(createdId);
	});

	it('règle 3 : un palier arrivé à sa date ne change PAS le programme tout seul', async () => {
		const stage = await camille.collection('item_stages').getOne(due);
		expect(stage.applied_at).toBe('');
		expect(stage.due_day <= new Date().toISOString().slice(0, 10)).toBe(true);
		// Le dosage vu par le patient reste celui d'avant, tant que le kiné n'a rien fait.
		const item = await leo.collection('program_items').getOne(ID.itemLeo1);
		expect([item.sets, item.reps]).toEqual([3, 10]);
		expect(stage.reps).toBe(12);
	});

	it('application par le kiné : dosage et palier changés ensemble (transaction), puis remis', async () => {
		const batch = camille.createBatch();
		batch.collection('program_items').update(ID.itemLeo1, { reps: 12 });
		batch
			.collection('item_stages')
			.update(due, { applied_at: '2026-12-18 09:00:00.000Z', previous: { sets: 3, reps: 10 } });
		await batch.send();
		expect((await leo.collection('program_items').getOne(ID.itemLeo1)).reps).toBe(12);
		// Un autre kiné ne peut pas appliquer (ni l'un ni l'autre).
		const other = dominique.createBatch();
		other.collection('program_items').update(ID.itemLeo1, { reps: 20 });
		other.collection('item_stages').update(due, { applied_at: '' });
		await expectDenied(other.send());
		// Remise en état (la grille laisse la base comme elle l'a trouvée).
		const undo = camille.createBatch();
		undo.collection('program_items').update(ID.itemLeo1, { reps: 10 });
		undo.collection('item_stages').update(due, { applied_at: '', previous: null });
		await undo.send();
		expect((await leo.collection('program_items').getOne(ID.itemLeo1)).reps).toBe(10);
	});
});

describe('lectures du patient filtrées par son compte (A5, un seul aller-retour)', () => {
	const own = (u: string) => `patient.user = "${u}"`;

	it('son programme actif avec sa fiche (expand) et ses exercices, par le compte', async () => {
		const programs = await leo.collection('programs').getFullList({
			filter: `${own(ID.userLeo)} && active = true`,
			expand: 'patient'
		});
		expect(programs.map((p) => p.id)).toEqual([ID.programLeo]);
		expect(programs[0].expand?.patient?.id).toBe(ID.patientLeo);
		const items = await leo.collection('program_items').getFullList({
			filter: `program.${own(ID.userLeo)} && program.active = true && status != "arrete"`
		});
		expect(items.length).toBeGreaterThan(0);
		expect(items.every((i) => i.program === ID.programLeo)).toBe(true);
	});

	it('le filtre par compte ne fait rien voir d’un autre patient', async () => {
		const other = ID.userHugo;
		expect(await leo.collection('programs').getFullList({ filter: own(other) })).toEqual([]);
		expect(
			await leo.collection('program_items').getFullList({ filter: `program.${own(other)}` })
		).toEqual([]);
		expect(await leo.collection('sessions').getFullList({ filter: own(other) })).toEqual([]);
		expect(
			await leo.collection('session_items').getFullList({ filter: `session.${own(other)}` })
		).toEqual([]);
		expect(await leo.collection('daily_activities').getFullList({ filter: own(other) })).toEqual(
			[]
		);
		expect(await leo.collection('assessments').getFullList({ filter: own(other) })).toEqual([]);
		// Et un kiné ne voit pas, par ce chemin, le patient d'un autre kiné.
		expect(await camille.collection('sessions').getFullList({ filter: own(other) })).toEqual([]);
	});

	it('ses séances, notes d’exercices, activités et mesures, par le compte', async () => {
		const sessions = await leo.collection('sessions').getFullList({ filter: own(ID.userLeo) });
		expect(sessions.length).toBeGreaterThan(0);
		expect(sessions.every((s) => s.patient === ID.patientLeo)).toBe(true);
		const assessments = await leo
			.collection('assessments')
			.getFullList({ filter: own(ID.userLeo) });
		expect(assessments.length).toBeGreaterThan(0);
	});
});

describe('program_templates (programmes modèles)', () => {
	const tpl = ID.template(1);

	it('liste et lecture : kinés seulement (ni patient ni visiteur)', async () => {
		expect(await listed(camille, 'program_templates', tpl)).toBe(true);
		expect(await listed(dominique, 'program_templates', tpl)).toBe(true);
		expect(await listed(leo, 'program_templates', tpl)).toBe(false);
		expect(await leo.collection('program_templates').getFullList()).toEqual([]);
		await camille.collection('program_templates').getOne(tpl);
		await expectDenied(leo.collection('program_templates').getOne(tpl));
		await expectDenied(hugo.collection('program_templates').getOne(tpl));
		await expectDenied(client().collection('program_templates').getOne(tpl));
	});

	it('création, modification, suppression : personne depuis l’app (contenu préparé et relu)', async () => {
		const data = {
			slug: 'modele-pirate',
			title: 'Modèle',
			condition: 'x',
			category: 'rachis',
			summary: 'x',
			sessions_per_week: 3,
			items: [],
			sources: 'x',
			status: 'valide'
		};
		await expectDenied(camille.collection('program_templates').create(data));
		await expectDenied(leo.collection('program_templates').create(data));
		await expectDenied(camille.collection('program_templates').update(tpl, { status: 'valide' }));
		await expectDenied(leo.collection('program_templates').update(tpl, { title: 'x' }));
		await expectDenied(camille.collection('program_templates').delete(tpl));
		await expectDenied(leo.collection('program_templates').delete(tpl));
		const still = await admin.collection('program_templates').getOne(tpl);
		expect(still.status).toBe('a_valider');
	});

	it('aucun lien avec les patients : le modèle ne désigne personne', async () => {
		const rec = await camille.collection('program_templates').getOne(tpl);
		expect(Object.keys(rec)).not.toContain('patient');
		expect(Object.keys(rec)).not.toContain('program');
	});
});

describe('reference_sync (mémoire de la synchronisation du contenu de référence)', () => {
	it('aucune action depuis l’app : admin et serveur seulement', async () => {
		const rec = await admin
			.collection('reference_sync')
			.create({ key: 'exercises/essai-regles', hash: 'x', files: {} });
		try {
			expect(await listed(admin, 'reference_sync', rec.id)).toBe(true);
			for (const pb of [camille, leo, client()]) {
				await expectDenied(pb.collection('reference_sync').getList(1, 1));
				await expectDenied(pb.collection('reference_sync').getOne(rec.id));
				await expectDenied(pb.collection('reference_sync').create({ key: 'exercises/pirate' }));
				await expectDenied(pb.collection('reference_sync').update(rec.id, { hash: 'pirate' }));
				await expectDenied(pb.collection('reference_sync').delete(rec.id));
			}
			expect((await admin.collection('reference_sync').getOne(rec.id)).hash).toBe('x');
		} finally {
			await admin.collection('reference_sync').delete(rec.id);
		}
	});
});
