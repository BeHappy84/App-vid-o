import { describe, expect, it } from 'vitest';
import {
	kineWillBeAlerted,
	buildPayload,
	canSubmit,
	countSet,
	encouragement,
	localDay,
	markDone,
	markNotDone,
	mirrorForSide,
	monthGrid,
	newDraft,
	withMeasuredDuration,
	nextStep,
	reportPain,
	restoreDraft,
	sessionItems,
	sessionsThisWeek,
	startOfWeek
} from './session-flow.ts';
import type { SessionDraft } from './session-flow.ts';
import type { ProgramItem } from './types.ts';

const item = (id: string, order: number, status: ProgramItem['status'] = 'actif') =>
	({ id, order, status, sets: 3 }) as ProgramItem;

const ITEMS = [item('c', 3), item('a', 1), item('p', 2, 'en_pause'), item('x', 4, 'arrete')];
const NOW = new Date(2026, 11, 10, 18, 30); // jeudi 10 décembre 2026, heure locale

function draft() {
	return newDraft({
		sessionId: 'sess00000000001',
		userId: 'u1',
		patientId: 'p1',
		programId: 'prog1',
		items: ITEMS,
		now: NOW
	});
}

describe('exercices proposés', () => {
	it('seulement les actifs, dans l’ordre du kiné', () => {
		expect(sessionItems(ITEMS).map((i) => i.id)).toEqual(['a', 'c']);
		expect(draft().items.map((i) => i.itemId)).toEqual(['a', 'c']);
	});
});

describe('brouillon', () => {
	const expected = { userId: 'u1', programId: 'prog1', items: ITEMS, now: NOW };

	it('reprend un brouillon du jour', () => {
		const d = draft();
		expect(restoreDraft(JSON.stringify(d), expected)).toEqual(d);
	});

	it('reprend un brouillon d’avant l’effort et la durée, en les complétant', () => {
		const { startedAt: _s, effort: _e, durationMinutes: _d, ...old } = draft();
		expect(restoreDraft(JSON.stringify(old), expected)).toEqual({
			...old,
			startedAt: null,
			effort: null,
			durationMinutes: null
		});
	});

	it('abandonne un brouillon d’un autre jour, d’un autre patient ou d’un autre programme', () => {
		const raw = JSON.stringify(draft());
		const tomorrow = new Date(2026, 11, 11, 9, 0);
		expect(restoreDraft(raw, { ...expected, now: tomorrow })).toBeNull();
		expect(restoreDraft(raw, { ...expected, userId: 'u2' })).toBeNull();
		expect(restoreDraft(raw, { ...expected, programId: 'prog2' })).toBeNull();
		expect(restoreDraft('{pas du json', expected)).toBeNull();
		expect(restoreDraft(null, expected)).toBeNull();
	});

	it('abandonne le brouillon si le kiné a changé les exercices', () => {
		const raw = JSON.stringify(draft());
		const changed = [...ITEMS, item('n', 5)];
		expect(restoreDraft(raw, { ...expected, items: changed })).toBeNull();
	});
});

describe('exercice', () => {
	const base = draft().items[0];

	it('compte les séries sans dépasser le prévu', () => {
		let it1 = base;
		for (let i = 0; i < 5; i++) it1 = countSet(it1, 3);
		expect(it1.setsDone).toBe(3);
	});

	it('« Fait » sans compter = toutes les séries ; après 2 séries comptées = 2', () => {
		expect(markDone(base, 3).setsDone).toBe(3);
		expect(markDone(countSet(countSet(base, 3), 3), 3)).toMatchObject({
			outcome: 'done',
			setsDone: 2
		});
		expect(markNotDone(base).outcome).toBe('not_done');
	});

	it('douleur sous le seuil : notée, l’exercice continue', () => {
		const r = reportPain(base, 4, 6);
		expect(r).toMatchObject({ pain: 4, outcome: 'pending', stoppedForPain: false });
	});

	it('douleur AU seuil ou au-dessus : exercice arrêté (pas fait), séries conservées', () => {
		const r = reportPain(countSet(base, 3), 6, 6);
		expect(r).toMatchObject({ pain: 6, outcome: 'not_done', stoppedForPain: true, setsDone: 1 });
	});

	it('garde la douleur la plus forte signalée', () => {
		expect(reportPain(reportPain(base, 5, 8), 3, 8).pain).toBe(5);
	});

	it('miroir : animation faite à gauche, affichée en miroir pour le côté droit', () => {
		expect(mirrorForSide('droite')).toBe(true);
		expect(mirrorForSide('gauche')).toBe(false);
		expect(mirrorForSide('les_deux')).toBe(false);
	});
});

describe('enchaînement des étapes', () => {
	it('douleur avant → exercices → fin', () => {
		const d = draft();
		let step = nextStep(d, { kind: 'pain_before' });
		expect(step).toEqual({ kind: 'exercise', index: 0 });
		step = nextStep(d, step);
		expect(step).toEqual({ kind: 'exercise', index: 1 });
		expect(nextStep(d, step)).toEqual({ kind: 'end' });
	});

	it('sans exercice actif : directement la fin', () => {
		const d = { ...draft(), items: [] };
		expect(nextStep(d, { kind: 'pain_before' })).toEqual({ kind: 'end' });
	});
});

describe('envoi', () => {
	it('exige douleur avant, douleur après, effort, durée et ressenti', () => {
		const d = draft();
		expect(canSubmit(d)).toBe(false);
		expect(() => buildPayload(d)).toThrow();
		const full = {
			...d,
			painBefore: 0,
			painAfter: 0,
			feeling: 'adapte' as const,
			effort: 0,
			durationMinutes: 20
		};
		expect(canSubmit(full)).toBe(true);
		expect(canSubmit({ ...full, effort: null })).toBe(false);
		expect(canSubmit({ ...full, durationMinutes: null })).toBe(false);
		expect(canSubmit({ ...full, durationMinutes: 0 })).toBe(false);
	});

	it('propose la durée mesurée depuis le début, sans écraser celle choisie', () => {
		const d = draft(); // commencée à NOW
		const later = new Date(NOW.getTime() + 27 * 60_000 + 20_000);
		expect(withMeasuredDuration(d, later).durationMinutes).toBe(27);
		expect(withMeasuredDuration({ ...d, durationMinutes: 40 }, later).durationMinutes).toBe(40);
		// App restée ouverte des heures : pas de proposition, le patient choisit.
		const hoursLater = new Date(NOW.getTime() + 5 * 3600_000);
		expect(withMeasuredDuration(d, hoursLater).durationMinutes).toBeNull();
		expect(withMeasuredDuration({ ...d, startedAt: null }, later).durationMinutes).toBeNull();
	});

	it('une séance + une ligne par exercice proposé', () => {
		const d = draft();
		const ready = {
			...d,
			painBefore: 2,
			painAfter: 3,
			feeling: 'adapte' as const,
			effort: 4,
			durationMinutes: 25,
			comment: '  RAS  ',
			items: [markDone(d.items[0], 3), reportPain(d.items[1], 7, 6)]
		};
		const payload = buildPayload(ready);
		expect(payload.session).toEqual({
			id: 'sess00000000001',
			patient: 'p1',
			program: 'prog1',
			pain_before: 2,
			pain_after: 3,
			feeling: 'adapte',
			comment: 'RAS',
			effort_rpe: '4',
			duration_minutes: 25,
			heart_rate: 0,
			dyspnea: '',
			spo2: 0
		});
		expect(payload.items).toEqual([
			{ session: 'sess00000000001', program_item: 'a', done: true, sets_done: 3, pain: null },
			{ session: 'sess00000000001', program_item: 'c', done: false, sets_done: 0, pain: 7 }
		]);
	});
});

describe('semaine et calendrier', () => {
	it('la semaine commence le lundi', () => {
		expect(localDay(startOfWeek(NOW))).toBe('2026-12-07');
		expect(localDay(startOfWeek(new Date(2026, 11, 13, 23)))).toBe('2026-12-07'); // dimanche
		expect(localDay(startOfWeek(new Date(2026, 11, 7, 0, 5)))).toBe('2026-12-07'); // lundi
	});

	it('compte les séances depuis lundi', () => {
		const dates = [
			new Date(2026, 11, 6, 20), // dimanche d'avant
			new Date(2026, 11, 7, 8),
			new Date(2026, 11, 9, 12)
		];
		expect(sessionsThisWeek(dates, NOW)).toBe(2);
	});

	it('grille de décembre 2026 : commence un mardi, 5 semaines complètes', () => {
		const grid = monthGrid(2026, 11);
		expect(grid).toHaveLength(5);
		expect(grid[0][0].day).toBeNull();
		expect(grid[0][1]).toEqual({ day: 1, key: '2026-12-01' });
		expect(grid.flat().filter((c) => c.day !== null)).toHaveLength(31);
		grid.forEach((w) => expect(w).toHaveLength(7));
	});

	it('encourage sans reprocher', () => {
		expect(encouragement(3, 3)).toContain('Objectif de la semaine atteint');
		expect(encouragement(1, 3)).toContain('Première séance');
		expect(encouragement(2, 3)).toBe('Bravo ! Ça fait 2 séances sur 3 cette semaine.');
	});
});

describe('kineWillBeAlerted (message « ton kiné a été prévenu »)', () => {
	const draft = (painAfter: number | null, pains: (number | null)[]): SessionDraft => ({
		version: 1,
		sessionId: 's',
		userId: 'u',
		patientId: 'p',
		programId: 'g',
		day: '2026-12-10',
		step: { kind: 'end' },
		painBefore: 1,
		items: pains.map((pain, k) => ({
			itemId: `i${k}`,
			outcome: 'done',
			setsDone: 1,
			pain,
			stoppedForPain: false
		})),
		painAfter,
		feeling: 'adapte',
		comment: '',
		startedAt: null,
		effort: null,
		durationMinutes: null,
		heartRate: null,
		dyspnea: null,
		spo2: null
	});

	it('suit la règle du serveur (≥ seuil, pendant un exercice ou après)', () => {
		expect(kineWillBeAlerted(draft(5, [null, 5]), 6)).toBe(false);
		expect(kineWillBeAlerted(draft(6, [null, null]), 6)).toBe(true);
		expect(kineWillBeAlerted(draft(2, [null, 7]), 6)).toBe(true);
	});
});

describe('fréquence cardiaque de fin (B11)', () => {
	const ready = (heartRate: number | null) => ({
		...newDraft({
			sessionId: 'sess00000000001',
			userId: 'u',
			patientId: 'p',
			programId: 'prog',
			items: [],
			now: new Date(2026, 11, 18, 10)
		}),
		painBefore: 2,
		painAfter: 2,
		effort: 4,
		durationMinutes: 20,
		feeling: 'adapte' as const,
		heartRate
	});

	it('facultative : envoyée telle quelle, 0 si non donnée', () => {
		expect(buildPayload(ready(112)).session.heart_rate).toBe(112);
		expect(buildPayload(ready(null)).session.heart_rate).toBe(0);
	});

	it('une valeur mal écrite bloque l’envoi (pas de perte silencieuse)', () => {
		expect(canSubmit(ready(Number.NaN))).toBe(false);
		expect(canSubmit(ready(112))).toBe(true);
	});

	it('brouillon ancien sans FC, ou FC mal écrite : repris sans FC', () => {
		const now = new Date(2026, 11, 18, 11);
		const base = ready(null);
		const { heartRate: _drop, ...old } = base;
		void _drop;
		const restored = restoreDraft(JSON.stringify(old), {
			userId: 'u',
			programId: 'prog',
			items: [],
			now
		});
		expect(restored?.heartRate).toBeNull();
		const bad = restoreDraft(JSON.stringify({ ...base, heartRate: 999 }), {
			userId: 'u',
			programId: 'prog',
			items: [],
			now
		});
		expect(bad?.heartRate).toBeNull();
	});
});

describe('essoufflement et saturation de fin (B12)', () => {
	const ready = (extra: { dyspnea?: number | null; spo2?: number | null }) => ({
		...newDraft({
			sessionId: 'sess00000000001',
			userId: 'u',
			patientId: 'p',
			programId: 'prog',
			items: [],
			now: new Date(2026, 11, 18, 10)
		}),
		painBefore: 2,
		painAfter: 2,
		effort: 4,
		durationMinutes: 20,
		feeling: 'adapte' as const,
		...extra
	});

	it('facultatifs : envoyés tels quels, vides si non donnés', () => {
		const p = buildPayload(ready({ dyspnea: 0, spo2: 93 })).session;
		expect([p.dyspnea, p.spo2]).toEqual(['0', 93]);
		const empty = buildPayload(ready({})).session;
		expect([empty.dyspnea, empty.spo2]).toEqual(['', 0]);
	});

	it('une saturation mal écrite bloque l’envoi', () => {
		expect(canSubmit(ready({ spo2: Number.NaN }))).toBe(false);
		expect(canSubmit(ready({ spo2: 96 }))).toBe(true);
	});

	it('brouillon ancien (sans ces champs) ou valeurs impossibles : repris sans elles', () => {
		const now = new Date(2026, 11, 18, 11);
		const expected = { userId: 'u', programId: 'prog', items: [], now };
		const { dyspnea: _d, spo2: _s, ...old } = ready({});
		void _d;
		void _s;
		const restored = restoreDraft(JSON.stringify(old), expected);
		expect([restored?.dyspnea, restored?.spo2]).toEqual([null, null]);
		const bad = restoreDraft(JSON.stringify(ready({ dyspnea: 12, spo2: 140 })), expected);
		expect([bad?.dyspnea, bad?.spo2]).toEqual([null, null]);
		const good = restoreDraft(JSON.stringify(ready({ dyspnea: 3, spo2: 92 })), expected);
		expect([good?.dyspnea, good?.spo2]).toEqual([3, 92]);
	});
});
