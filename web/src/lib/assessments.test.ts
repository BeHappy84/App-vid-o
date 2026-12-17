import { describe, expect, it } from 'vitest';
import {
	ASSESSMENT_ORDER,
	ASSESSMENT_TESTS,
	checkDraft,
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
				note: 'canne à droite'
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
