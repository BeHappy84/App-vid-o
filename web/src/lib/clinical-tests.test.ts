import { describe, expect, it } from 'vitest';
import {
	CLINICAL_TESTS,
	filterTests,
	resultStatus,
	ROOTS,
	sortTests,
	TEST_SOURCES,
	type TestFilters
} from './clinical-tests.ts';

const none: TestFilters = { query: '', kind: '', region: '', root: '' };

describe('fiches de la rubrique Tests (D18)', () => {
	it('identifiants uniques, toutes « à valider », chaque source existe', () => {
		const ids = CLINICAL_TESTS.map((t) => t.id);
		expect(new Set(ids).size).toBe(ids.length);
		for (const t of CLINICAL_TESTS) {
			expect(t.status).toBe('a_valider');
			expect(t.sources.length).toBeGreaterThan(0);
			for (const s of t.sources) expect(TEST_SOURCES[s], `${t.id} : ${s}`).toBeTruthy();
			for (const field of [t.title, t.patientPosition, t.examiner, t.procedure, t.response])
				expect(field.trim(), t.id).not.toBe('');
		}
	});

	it('chaque source cite une année et un lieu de publication lisible', () => {
		for (const [key, text] of Object.entries(TEST_SOURCES))
			expect(text, key).toMatch(/(19|20)\d\d/);
	});

	it('lot 1 : un muscle clé et un point sensitif clé par racine ISNCSCI', () => {
		for (const root of ['C5', 'C6', 'C7', 'C8', 'T1', 'L2', 'L3', 'L4', 'L5', 'S1'] as const) {
			const at = CLINICAL_TESTS.filter((t) => t.roots.includes(root));
			expect(
				at.filter((t) => t.kind === 'moteur'),
				root
			).toHaveLength(1);
			expect(
				at.filter((t) => t.kind === 'sensibilite'),
				root
			).toHaveLength(1);
		}
		expect(CLINICAL_TESTS.filter((t) => t.kind === 'reflexe').length).toBeGreaterThanOrEqual(6);
	});

	it('la cotation va avec le type de test', () => {
		const expected = {
			moteur: 'mrc',
			sensibilite: 'sensibilite',
			reflexe: 'ninds',
			suivi: 'valeur'
		};
		for (const t of CLINICAL_TESTS) expect(t.grading, t.id).toBe(expected[t.kind]);
	});

	it('aucune conclusion clinique dans les fiches (règle 3)', () => {
		const forbidden =
			/diagnosti|pathologique|anormal|lésion d[eu] |atteinte d[eu] |signe d[eu] |évoque|suggère|il faut traiter/i;
		for (const t of CLINICAL_TESTS)
			for (const field of [t.examiner, t.procedure, t.response, t.notes ?? ''])
				expect(field, t.id).not.toMatch(forbidden);
	});
});

describe('recherche et filtres', () => {
	it('sans filtre : tout', () => {
		expect(filterTests(CLINICAL_TESTS, none)).toHaveLength(CLINICAL_TESTS.length);
	});

	it('par muscle, sans accents ni majuscules', () => {
		const r = filterTests(CLINICAL_TESTS, { ...none, query: 'TIBIAL anterieur' });
		expect(r.map((t) => t.id)).toEqual(['moteur-l4-releveurs-cheville']);
	});

	it('par racine : moteur, sensibilité et réflexe de L4', () => {
		const r = filterTests(CLINICAL_TESTS, { ...none, root: 'L4' }).map((t) => t.kind);
		expect(r.sort()).toEqual(['moteur', 'reflexe', 'sensibilite']);
	});

	it('type et région se combinent', () => {
		const r = filterTests(CLINICAL_TESTS, { ...none, kind: 'reflexe', region: 'membre_superieur' });
		expect(r).toHaveLength(3);
		expect(r.every((t) => t.kind === 'reflexe' && t.region === 'membre_superieur')).toBe(true);
	});

	it('rangement du haut vers le bas du corps, mesures de suivi à la fin', () => {
		const sorted = sortTests(CLINICAL_TESTS);
		expect(sorted[0].roots[0]).toBe('C5');
		expect(sorted[0].kind).toBe('moteur');
		expect(sorted.at(-1)?.kind).toBe('suivi');
		const ranks = sorted.filter((t) => t.roots.length).map((t) => ROOTS.indexOf(t.roots[0]));
		expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
	});

	it('message du nombre de résultats', () => {
		expect(resultStatus(29, 29)).toBe('29 tests.');
		expect(resultStatus(0, 29)).toBe('Aucun test ne correspond.');
		expect(resultStatus(3, 29)).toBe('3 tests sur 29.');
	});
});
