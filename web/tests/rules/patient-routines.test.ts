/**
 * Routines d'étirement rendues disponibles par le kiné (D17, collection patient_routines) :
 * le kiné du patient crée, modifie, retire ; le patient lit les siennes (et les fiches qui y
 * sont, même non validées) ; personne d'autre. Le serveur écrit lui-même le champ `exercises`.
 */
import PocketBase, { ClientResponseError } from 'pocketbase';
import { beforeAll, describe, expect, inject, it } from 'vitest';
import { DEMO_PASSWORD, EMAIL, ID, SUPERUSER } from './fixtures.ts';

const url = inject('pbUrl');
const ROUTINE_LEO = 'seedrout0000001';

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

const item = (exercise: string, side = 'les_deux') => ({
	exercise,
	sets: 2,
	reps: 0,
	hold_seconds: 30,
	rest_seconds: 15,
	side,
	note: ''
});

let admin: PocketBase;
let camille: PocketBase;
let dominique: PocketBase;
let leo: PocketBase;
let rose: PocketBase;
/** Fiche de la routine de Léo, non validée, absente de son programme. */
let routineOnlyExercise: string;

beforeAll(async () => {
	admin = client();
	await admin.collection('_superusers').authWithPassword(SUPERUSER.email, SUPERUSER.password);
	[camille, dominique, leo, rose] = await Promise.all([
		login(EMAIL.kine1),
		login(EMAIL.kine2),
		login(EMAIL.leo),
		login(EMAIL.rose)
	]);
	const routine = await admin.collection('patient_routines').getOne(ROUTINE_LEO);
	const inProgram = new Set(
		(
			await admin.collection('program_items').getFullList({
				filter: `program.patient = "${ID.patientLeo}"`,
				fields: 'exercise'
			})
		).map((i) => i.exercise as string)
	);
	const candidates = await admin.collection('exercises').getFullList({
		filter: `status != "valide"`,
		fields: 'id'
	});
	const notValidated = new Set(candidates.map((c) => c.id));
	const found = (routine.exercises as string[]).find(
		(id) => !inProgram.has(id) && notValidated.has(id)
	);
	if (!found) throw new Error('La routine de démo devrait contenir une fiche hors programme');
	routineOnlyExercise = found;
});

describe('patient_routines : lecture', () => {
	it('le patient lit ses routines, pas celles des autres', async () => {
		const mine = await leo.collection('patient_routines').getFullList();
		expect(mine.map((r) => r.id)).toEqual([ROUTINE_LEO]);
		expect(await rose.collection('patient_routines').getFullList()).toEqual([]);
		await expectDenied(rose.collection('patient_routines').getOne(ROUTINE_LEO));
	});

	it('le kiné du patient lit ; un autre kiné ne voit rien', async () => {
		await camille.collection('patient_routines').getOne(ROUTINE_LEO);
		expect(await dominique.collection('patient_routines').getFullList()).toEqual([]);
		await expectDenied(dominique.collection('patient_routines').getOne(ROUTINE_LEO));
	});

	it('le patient lit les fiches de sa routine (même non validées), un autre patient non', async () => {
		const ex = await leo.collection('exercises').getOne(routineOnlyExercise);
		expect(ex.id).toBe(routineOnlyExercise);
		await expectDenied(rose.collection('exercises').getOne(routineOnlyExercise));
		const expanded = await leo
			.collection('patient_routines')
			.getOne(ROUTINE_LEO, { expand: 'exercises' });
		expect((expanded.expand?.exercises as unknown[]).length).toBe(
			(expanded.exercises as string[]).length
		);
	});

	it('la routine n’ouvre pas au patient les repères de dosage (kinés seulement)', async () => {
		expect(
			await leo
				.collection('exercise_dosages')
				.getFullList({ filter: `exercise = "${routineOnlyExercise}"` })
		).toEqual([]);
	});
});

describe('patient_routines : écriture', () => {
	it('le patient ne crée, ne modifie ni ne retire rien', async () => {
		await expectDenied(
			leo.collection('patient_routines').create({
				patient: ID.patientLeo,
				title: 'Ma routine',
				items: [item(routineOnlyExercise)]
			})
		);
		await expectDenied(leo.collection('patient_routines').update(ROUTINE_LEO, { title: 'X' }));
		await expectDenied(leo.collection('patient_routines').delete(ROUTINE_LEO));
	});

	it('un autre kiné ne touche pas à la routine de Léo ni n’en crée pour lui', async () => {
		await expectDenied(
			dominique.collection('patient_routines').update(ROUTINE_LEO, { title: 'X' })
		);
		await expectDenied(dominique.collection('patient_routines').delete(ROUTINE_LEO));
		await expectDenied(
			dominique.collection('patient_routines').create({
				patient: ID.patientLeo,
				title: 'Intrus',
				items: [item(routineOnlyExercise)]
			})
		);
	});

	it('le kiné crée pour son patient ; le serveur déduit les fiches de la liste', async () => {
		const other = ID.exercise(1);
		const created = await camille.collection('patient_routines').create({
			patient: ID.patientRose,
			title: 'Routine de test',
			items: [item(routineOnlyExercise), item(routineOnlyExercise, 'sans_objet')],
			// Liste envoyée par le client : ignorée, le serveur écrit la sienne.
			exercises: [routineOnlyExercise, other]
		});
		try {
			expect(created.exercises).toEqual([routineOnlyExercise]);
			// Rose lit maintenant cette fiche, grâce à la routine.
			await rose.collection('exercises').getOne(routineOnlyExercise);
			// Le kiné ne peut pas la déplacer vers un autre patient.
			await expectDenied(
				camille.collection('patient_routines').update(created.id, { patient: ID.patientLeo })
			);
			// Modification de la liste : le champ `exercises` suit.
			const updated = await camille
				.collection('patient_routines')
				.update(created.id, { items: [item(other)] });
			expect(updated.exercises).toEqual([other]);
		} finally {
			await camille.collection('patient_routines').delete(created.id);
		}
		await expectDenied(rose.collection('exercises').getOne(routineOnlyExercise));
	});

	it('refuse un patient d’un autre kiné et une liste invalide', async () => {
		await expectDenied(
			camille.collection('patient_routines').create({
				patient: ID.patientHugo,
				title: 'Pas mon patient',
				items: [item(routineOnlyExercise)]
			})
		);
		for (const items of [[], [item(routineOnlyExercise, 'a_choisir')], [{ ...item('x') }]])
			await expectDenied(
				camille.collection('patient_routines').create({
					patient: ID.patientRose,
					title: 'Invalide',
					items
				})
			);
		expect(
			await camille
				.collection('patient_routines')
				.getFullList({ filter: `patient = "${ID.patientRose}"` })
		).toEqual([]);
	});
});
