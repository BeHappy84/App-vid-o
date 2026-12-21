import { describe, expect, it } from 'vitest';
import {
	draftFromItem,
	hasErrors,
	newDraftItem,
	planProgramSave,
	validateDraft,
	type ProgramFields
} from './program-draft.ts';
import type { ProgramItem } from './types.ts';

const fields: ProgramFields = {
	title: ' Genou ',
	goal: '',
	start_date: '2026-12-01 00:00:00.000Z',
	end_date: '',
	active: true,
	sessions_per_week: 3,
	pain_threshold: 6,
	auto_pause_on_pain: true,
	inactivity_days_alert: 4,
	effort_threshold: 0,
	activity_goal_minutes: 0,
	pause_start: '',
	pause_end: '',
	pause_note: '',
	ask_heart_rate: false,
	hr_target_min: 0,
	hr_target_max: 0,
	hr_alert: 0,
	ask_dyspnea: false,
	dyspnea_alert: 0,
	ask_spo2: false,
	spo2_alert: 0,
	safety_note: ''
};

const exercise = (id: string) => ({ id, title: id, status: 'valide' as const });

const item = (id: string, order: number, o: Partial<ProgramItem> = {}) =>
	({
		id,
		program: 'prog',
		exercise: `ex-${id}`,
		order,
		sets: 3,
		reps: 10,
		hold_seconds: 0,
		rest_seconds: 45,
		side: 'les_deux',
		load: '',
		custom_instructions: '',
		status: 'actif',
		pause_reason: '',
		expand: { exercise: { id: `ex-${id}`, title: id, status: 'valide' } },
		...o
	}) as unknown as ProgramItem;

let n = 0;
const base = {
	newProgramId: 'newprog',
	patientId: 'pat',
	kineId: 'kine',
	fields,
	otherActiveProgramId: null,
	newId: () => `new${++n}`
};

describe('plan d’enregistrement d’un programme', () => {
	it('crée le programme puis ses exercices, rattachés à l’id généré', () => {
		n = 0;
		const ops = planProgramSave({
			...base,
			program: null,
			originalItems: [],
			items: [newDraftItem(exercise('a'), 'k1'), newDraftItem(exercise('b'), 'k2')]
		});
		expect(ops.map((o) => `${o.kind}:${o.collection}`)).toEqual([
			'create:programs',
			'create:program_items',
			'create:program_items'
		]);
		expect(ops[0]).toMatchObject({
			data: { id: 'newprog', patient: 'pat', kine: 'kine', title: 'Genou' }
		});
		expect(ops[2]).toMatchObject({
			data: { id: 'new2', program: 'newprog', exercise: 'b', order: 1 }
		});
	});

	it('désactive d’abord l’autre programme actif du patient', () => {
		const ops = planProgramSave({
			...base,
			program: null,
			originalItems: [],
			items: [],
			otherActiveProgramId: 'old'
		});
		expect(ops[0]).toEqual({
			kind: 'update',
			collection: 'programs',
			id: 'old',
			data: { active: false }
		});
	});

	it('ne désactive rien si le programme reste inactif', () => {
		const ops = planProgramSave({
			...base,
			fields: { ...fields, active: false },
			program: null,
			originalItems: [],
			items: [],
			otherActiveProgramId: 'old'
		});
		expect(ops.some((o) => o.kind === 'update' && o.id === 'old')).toBe(false);
	});

	it('n’envoie que les changements : suppression, réordonnancement, modification', () => {
		const originals = [item('a', 0), item('b', 1), item('c', 2)];
		const drafts = [draftFromItem(originals[2]), draftFromItem(originals[0])]; // b retiré, c remonté
		drafts[1].sets = 4;
		const ops = planProgramSave({
			...base,
			program: { id: 'prog' },
			originalItems: originals,
			items: drafts
		});
		expect(ops).toEqual([
			{
				kind: 'update',
				collection: 'programs',
				id: 'prog',
				data: expect.objectContaining({ title: 'Genou' })
			},
			{ kind: 'delete', collection: 'program_items', id: 'b' },
			{
				kind: 'update',
				collection: 'program_items',
				id: 'c',
				data: expect.objectContaining({ order: 0 }),
				itemKey: 'c'
			},
			{
				kind: 'update',
				collection: 'program_items',
				id: 'a',
				data: expect.objectContaining({ order: 1, sets: 4 }),
				itemKey: 'a'
			}
		]);
	});

	it('n’envoie rien pour un exercice inchangé', () => {
		const originals = [item('a', 0)];
		const ops = planProgramSave({
			...base,
			program: { id: 'prog' },
			originalItems: originals,
			items: [draftFromItem(originals[0])]
		});
		expect(ops).toHaveLength(1); // seulement le programme
	});

	it('efface le motif quand un exercice n’est plus en pause', () => {
		const originals = [item('a', 0, { status: 'en_pause', pause_reason: 'Douleur 7/10 le 02/12' })];
		const draft = draftFromItem(originals[0]);
		draft.status = 'actif';
		const ops = planProgramSave({
			...base,
			program: { id: 'prog' },
			originalItems: originals,
			items: [draft]
		});
		expect(ops[1]).toMatchObject({ data: { status: 'actif', pause_reason: '' } });
	});
});

describe('validation du brouillon', () => {
	it('accepte un brouillon correct', () => {
		expect(hasErrors(validateDraft(fields, [newDraftItem(exercise('a'), 'k')]))).toBe(false);
	});

	it('signale les erreurs du programme', () => {
		const e = validateDraft(
			{
				...fields,
				title: ' ',
				start_date: '',
				sessions_per_week: 0,
				pain_threshold: 11,
				inactivity_days_alert: 0,
				effort_threshold: 11,
				activity_goal_minutes: -1
			},
			[]
		);
		expect(Object.keys(e.program).sort()).toEqual(
			[
				'activity_goal_minutes',
				'effort_threshold',
				'inactivity_days_alert',
				'pain_threshold',
				'sessions_per_week',
				'start_date',
				'title'
			].sort()
		);
	});

	it('seuil d’effort : facultatif (0 = pas d’alerte), sinon de 1 à 10', () => {
		expect(validateDraft({ ...fields, effort_threshold: 0 }, []).program).toEqual({});
		expect(validateDraft({ ...fields, effort_threshold: 7 }, []).program).toEqual({});
		expect(validateDraft({ ...fields, effort_threshold: 2.5 }, []).program.effort_threshold).toBe(
			'Entre 1 et 10, ou vide pour aucune alerte.'
		);
	});

	it('refuse une fin avant le début', () => {
		const e = validateDraft({ ...fields, end_date: '2026-11-01 00:00:00.000Z' }, []);
		expect(e.program.end_date).toBeDefined();
	});

	it('exige répétitions ou maintien, et un motif pour une pause', () => {
		const a = { ...newDraftItem(exercise('a'), 'a'), reps: 0, hold_seconds: 0 };
		const b = {
			...newDraftItem(exercise('b'), 'b'),
			status: 'en_pause' as const,
			pause_reason: ''
		};
		const e = validateDraft(fields, [a, b]);
		expect(e.items.a.dosage).toBeDefined();
		expect(e.items.b.pause_reason).toBeDefined();
	});
});

describe('fréquence cardiaque dans le programme (B11)', () => {
	it('réglages vérifiés avec le reste du programme', () => {
		expect(
			validateDraft(
				{ ...fields, ask_heart_rate: true, hr_target_min: 100, hr_target_max: 120, hr_alert: 130 },
				[]
			).program
		).toEqual({});
		expect(
			validateDraft({ ...fields, ask_heart_rate: true, hr_alert: 20 }, []).program.hr_alert
		).toMatch(/Entre 30 et 250/);
	});
});

describe('essoufflement et saturation dans le programme (B12)', () => {
	it('réglages vérifiés avec le reste du programme', () => {
		const ok = { ...fields, ask_dyspnea: true, dyspnea_alert: 6, ask_spo2: true, spo2_alert: 88 };
		expect(validateDraft(ok, []).program).toEqual({});
		expect(validateDraft({ ...ok, spo2_alert: 100 }, []).program.spo2_alert).toMatch(
			/Entre 70 et 99/
		);
		expect(validateDraft({ ...ok, ask_dyspnea: false }, []).program.dyspnea_alert).toMatch(/Coche/);
	});
});

describe('consigne de sécurité du kiné (A14)', () => {
	it('facultative, 300 caractères au plus', () => {
		expect(validateDraft({ ...fields, safety_note: '' }, []).program).toEqual({});
		expect(validateDraft({ ...fields, safety_note: 'x'.repeat(300) }, []).program).toEqual({});
		expect(validateDraft({ ...fields, safety_note: 'x'.repeat(301) }, []).program.safety_note).toBe(
			'300 caractères au plus.'
		);
	});
});

describe('fractionné (idée 8)', () => {
	const intervalDraft = (o: Record<string, unknown> = {}) => ({
		...newDraftItem(exercise('velo'), 'k-velo'),
		interval: true,
		sets: 6,
		reps: 10,
		hold_seconds: 5,
		rest_seconds: 120,
		work_seconds: 180,
		warmup_minutes: 5,
		cooldown_minutes: 5,
		...o
	});

	it('exige une durée active écrite par le kiné (aucune valeur proposée)', () => {
		const e = validateDraft(fields, [intervalDraft({ work_seconds: 0 })]);
		expect(e.items['k-velo']?.work_seconds).toMatch(/10 s/);
		expect(validateDraft(fields, [intervalDraft()]).items).toEqual({});
		// Ni répétitions ni maintien demandés pour un fractionné.
		expect(validateDraft(fields, [intervalDraft({ reps: 0, hold_seconds: 0 })]).items).toEqual({});
	});

	it('enregistre les durées du fractionné et met répétitions et maintien à 0', () => {
		const ops = planProgramSave({
			program: null,
			newProgramId: 'p',
			patientId: 'pat',
			kineId: 'k',
			fields,
			originalItems: [],
			items: [intervalDraft()],
			otherActiveProgramId: null,
			newId: () => 'id'
		});
		const created = ops.find((op) => op.kind === 'create' && op.collection === 'program_items');
		expect(created && 'data' in created ? created.data : null).toMatchObject({
			sets: 6,
			reps: 0,
			hold_seconds: 0,
			rest_seconds: 120,
			work_seconds: 180,
			warmup_minutes: 5,
			cooldown_minutes: 5
		});
	});

	it('case décochée : aucune durée de fractionné enregistrée ; relu depuis la base', () => {
		const ops = planProgramSave({
			program: null,
			newProgramId: 'p',
			patientId: 'pat',
			kineId: 'k',
			fields,
			originalItems: [],
			items: [intervalDraft({ interval: false })],
			otherActiveProgramId: null,
			newId: () => 'id'
		});
		const created = ops.find((op) => op.kind === 'create' && op.collection === 'program_items');
		expect(created && 'data' in created ? created.data : null).toMatchObject({
			reps: 10,
			work_seconds: 0,
			warmup_minutes: 0,
			cooldown_minutes: 0
		});
		expect(draftFromItem(item('v', 0, { work_seconds: 60 }))).toMatchObject({
			interval: true,
			work_seconds: 60
		});
		expect(draftFromItem(item('w', 0)).interval).toBe(false);
	});
});
