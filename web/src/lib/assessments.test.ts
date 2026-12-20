import { describe, expect, it } from 'vitest';
import {
	ASSESSMENT_ORDER,
	ASSESSMENT_TESTS,
	EMPTY_CONDITIONS,
	checkDraft,
	conditionChanges,
	conditionsText,
	draftFromAssessment,
	formatAssessmentValue,
	seriesByTest,
	seriesSummary,
	type AssessmentDraft
} from './assessments.ts';
import type { Assessment } from './types.ts';

const draft = (over: Partial<AssessmentDraft> = {}): AssessmentDraft => ({
	test: 'tug',
	day: '2026-12-10',
	value: '12,5',
	heartRate: '',
	effort: '',
	note: '  canne à droite ',
	...EMPTY_CONDITIONS,
	...over
});

const TODAY = '2026-12-17';

describe('mesures de suivi : vérification de la saisie du kiné', () => {
	it('accepte la virgule décimale, FC et effort vides = 0, note nettoyée', () => {
		expect(checkDraft(draft(), TODAY)).toEqual({
			ok: true,
			data: {
				test: 'tug',
				day: '2026-12-10',
				value: 12.5,
				heart_rate: 0,
				effort: 0,
				note: 'canne à droite',
				aid: '',
				stops: '',
				track_m: 0,
				oxygen_lpm: 0,
				spo2: 0,
				dyspnea: ''
			}
		});
	});

	it('arrondit le TUG au dixième', () => {
		const r = checkDraft(draft({ value: '9.87' }), TODAY);
		expect(r.ok && r.data.value).toBe(9.9);
	});

	it('refuse une date absente ou future', () => {
		expect(checkDraft(draft({ day: '' }), TODAY)).toMatchObject({ ok: false, field: 'day' });
		expect(checkDraft(draft({ day: '2026-12-18' }), TODAY)).toMatchObject({
			ok: false,
			field: 'day'
		});
		expect(checkDraft(draft({ day: TODAY }), TODAY).ok).toBe(true);
	});

	it('refuse un résultat vide, hors bornes, ou décimal pour un comptage', () => {
		expect(checkDraft(draft({ value: '' }), TODAY)).toMatchObject({ field: 'value' });
		expect(checkDraft(draft({ value: 'abc' }), TODAY)).toMatchObject({ field: 'value' });
		expect(checkDraft(draft({ test: 'marche_6min', value: '2000' }), TODAY)).toMatchObject({
			field: 'value'
		});
		expect(checkDraft(draft({ test: 'lever_chaise_30s', value: '12,5' }), TODAY)).toMatchObject({
			field: 'value'
		});
		// 0 lever est une vraie mesure (le patient n'a pas pu se lever) : acceptée.
		expect(checkDraft(draft({ test: 'lever_chaise_30s', value: '0' }), TODAY).ok).toBe(true);
	});

	it('FC et effort : entiers dans les bornes, ou vides', () => {
		expect(checkDraft(draft({ heartRate: '20' }), TODAY)).toMatchObject({ field: 'heartRate' });
		expect(checkDraft(draft({ heartRate: '95,5' }), TODAY)).toMatchObject({ field: 'heartRate' });
		expect(checkDraft(draft({ effort: '11' }), TODAY)).toMatchObject({ field: 'effort' });
		const ok = checkDraft(draft({ heartRate: '112', effort: '5' }), TODAY);
		expect(ok.ok && [ok.data.heart_rate, ok.data.effort]).toEqual([112, 5]);
	});
});

describe('mesures de suivi : affichage', () => {
	it('unités et virgule française', () => {
		expect(formatAssessmentValue('tug', 12.5)).toBe('12,5 s');
		expect(formatAssessmentValue('tug', 10)).toBe('10,0 s');
		expect(formatAssessmentValue('marche_6min', 420)).toBe('420 m');
		expect(formatAssessmentValue('lever_chaise_30s', 11)).toBe('11 levers');
	});

	it('chaque test cite sa source et son protocole', () => {
		for (const test of ASSESSMENT_ORDER) {
			expect(ASSESSMENT_TESTS[test].source).toMatch(/https:\/\/pubmed\.ncbi\.nlm\.nih\.gov\/\d+\//);
			expect(ASSESSMENT_TESTS[test].protocol.length).toBeGreaterThan(40);
		}
	});

	const rec = (test: Assessment['test'], day: string, value: number, created = day) =>
		({ id: `${test}${day}${value}`, test, day, value, created }) as unknown as Assessment;

	it('range par test (ordre fixe), du plus ancien au plus récent', () => {
		const series = seriesByTest([
			rec('marche_6min', '2026-12-01', 380),
			rec('lever_chaise_30s', '2026-12-10', 12),
			rec('lever_chaise_30s', '2026-11-20', 9),
			rec('lever_chaise_30s', '2026-12-10', 13, '2026-12-10 10:00')
		]);
		expect(series.map((s) => s.test)).toEqual(['lever_chaise_30s', 'marche_6min']);
		expect(series[0].points.map((p) => p.value)).toEqual([9, 12, 13]);
	});

	it('résumé neutre : valeurs et écart chiffré, sans jugement', () => {
		const [tug] = seriesByTest([rec('tug', '2026-11-01', 14.2), rec('tug', '2026-12-01', 11.8)]);
		const text = seriesSummary(tug);
		expect(text).toBe(
			'Timed Up and Go : 2 mesures. Première le 01/11/2026 : 14,2 s ; dernière le 01/12/2026 : 11,8 s (écart de −2,4 s).'
		);
		expect(text).not.toMatch(/mieux|amélior|progr|normal|bon/i);
		const [one] = seriesByTest([rec('marche_6min', '2026-12-01', 380)]);
		expect(seriesSummary(one)).toBe(
			'Test de marche de 6 minutes : 1 mesure, le 01/12/2026 : 380 m.'
		);
	});
});

describe('tests de terrain : conditions de passation', () => {
	const base = (over: Partial<AssessmentDraft> = {}): AssessmentDraft => ({
		test: 'marche_6min',
		day: '2026-12-10',
		value: '410',
		heartRate: '',
		effort: '',
		note: '',
		...EMPTY_CONDITIONS,
		...over
	});

	it('marche de 6 min : toutes les conditions enregistrées, virgule acceptée pour l’oxygène', () => {
		const r = checkDraft(
			base({ aid: 'canne', stops: '2', trackM: '30', oxygen: '2,5', spo2: '91', dyspnea: '5' }),
			TODAY
		);
		expect(r.ok && r.data).toMatchObject({
			aid: 'canne',
			stops: '2',
			track_m: 30,
			oxygen_lpm: 2.5,
			spo2: 91,
			dyspnea: '5'
		});
	});

	it('vide = non noté (et « 0 arrêt » reste une vraie valeur)', () => {
		const r = checkDraft(base({ stops: '0' }), TODAY);
		expect(r.ok && r.data).toMatchObject({
			aid: '',
			stops: '0',
			track_m: 0,
			oxygen_lpm: 0,
			spo2: 0,
			dyspnea: ''
		});
	});

	it('refuse les valeurs hors bornes, champ par champ', () => {
		expect(checkDraft(base({ stops: '11' }), TODAY)).toMatchObject({ field: 'stops' });
		expect(checkDraft(base({ stops: '1,5' }), TODAY)).toMatchObject({ field: 'stops' });
		expect(checkDraft(base({ trackM: '2' }), TODAY)).toMatchObject({ field: 'trackM' });
		expect(checkDraft(base({ oxygen: '20' }), TODAY)).toMatchObject({ field: 'oxygen' });
		expect(checkDraft(base({ spo2: '101' }), TODAY)).toMatchObject({ field: 'spo2' });
		expect(checkDraft(base({ spo2: '40' }), TODAY)).toMatchObject({ field: 'spo2' });
		expect(checkDraft(base({ dyspnea: '12' }), TODAY)).toMatchObject({ field: 'dyspnea' });
	});

	it('une condition d’un autre test est effacée (le TUG ne garde que l’aide technique)', () => {
		const r = checkDraft(
			base({ test: 'tug', value: '12', aid: 'deambulateur', spo2: '91', stops: '3' }),
			TODAY
		);
		expect(r.ok && r.data).toMatchObject({ aid: 'deambulateur', spo2: 0, stops: '' });
		const chair = checkDraft(base({ test: 'lever_chaise_30s', value: '9', aid: 'canne' }), TODAY);
		expect(chair.ok && chair.data.aid).toBe('');
	});

	const full = (over: Partial<Assessment>) =>
		({
			id: 'x',
			test: 'marche_6min',
			day: '2026-12-01',
			value: 400,
			heart_rate: 0,
			effort: 0,
			note: '',
			aid: '',
			stops: '',
			track_m: 0,
			oxygen_lpm: 0,
			spo2: 0,
			dyspnea: '',
			created: '2026-12-01',
			...over
		}) as Assessment;

	it('conditions en clair, seulement ce qui a été noté', () => {
		expect(
			conditionsText(
				full({ aid: 'canne', stops: '1', track_m: 30, oxygen_lpm: 2, spo2: 92, dyspnea: '4' })
			)
		).toBe(
			'Une canne · 1 arrêt · couloir 30 m · oxygène 2 l/min · SpO2 fin 92 % · essoufflement 4/10'
		);
		expect(conditionsText(full({ stops: '0' }))).toBe('aucun arrêt');
		expect(conditionsText(full({}))).toBe('');
	});

	it('signale un changement de conditions entre deux mesures, sans jugement', () => {
		const before = full({ aid: 'canne', track_m: 30 });
		const after = full({ aid: 'aucune', track_m: 20, oxygen_lpm: 2 });
		const changes = conditionChanges(before, after);
		expect(changes).toEqual([
			'aide technique (Une canne → Sans aide)',
			'couloir (30 m → 20 m)',
			'oxygène (sans oxygène → 2 l/min)'
		]);
		for (const c of changes) expect(c).not.toMatch(/mieux|amélior|progr|normal|attention|risque/i);
	});

	it('ne compare pas ce qui n’a pas été noté, ni la première mesure', () => {
		expect(conditionChanges(undefined, full({ aid: 'canne' }))).toEqual([]);
		expect(conditionChanges(full({ aid: '' }), full({ aid: 'canne' }))).toEqual([]);
		expect(conditionChanges(full({ track_m: 0 }), full({ track_m: 30 }))).toEqual([]);
		expect(conditionChanges(full({ aid: 'canne' }), full({ aid: 'canne' }))).toEqual([]);
	});

	it('brouillon depuis une mesure enregistrée : aller-retour sans perte', () => {
		const a = full({
			aid: 'canne',
			stops: '0',
			track_m: 30,
			oxygen_lpm: 1.5,
			spo2: 90,
			dyspnea: '3'
		});
		const back = checkDraft(draftFromAssessment(a), TODAY);
		expect(back.ok && back.data).toMatchObject({
			aid: 'canne',
			stops: '0',
			track_m: 30,
			oxygen_lpm: 1.5,
			spo2: 90,
			dyspnea: '3'
		});
	});
});
