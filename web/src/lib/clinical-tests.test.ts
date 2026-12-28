import { describe, expect, it } from 'vitest';
import { REF } from '../../../scripts/exercises/refs.js';
import {
	CLINICAL_TESTS,
	filterTests,
	resultStatus,
	ROOTS,
	muscleGroups,
	sortTests,
	TEST_REGIONS,
	TEST_SOURCES,
	testById,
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
		const expected: Record<string, string[]> = {
			analytique: ['mrc', 'dynamometre'],
			moteur: ['mrc'],
			sensibilite: ['sensibilite'],
			reflexe: ['ninds'],
			suivi: ['valeur']
		};
		for (const t of CLINICAL_TESTS) expect(expected[t.kind], t.id).toContain(t.grading);
	});

	it('aucune conclusion clinique dans les fiches (règle 3)', () => {
		const forbidden =
			/diagnosti|pathologique|anormal|lésion d[eu] |atteinte d[eu] |signe d[eu] |évoque|suggère|il faut traiter/i;
		for (const t of CLINICAL_TESTS)
			for (const field of [
				t.examiner,
				t.procedure,
				t.response,
				t.notes ?? '',
				t.substitutions ?? '',
				t.gravity?.against ?? '',
				t.gravity?.facilitated ?? ''
			])
				expect(field, t.id).not.toMatch(forbidden);
	});
});

describe('testing analytique (D18b)', () => {
	const mmt = CLINICAL_TESTS.filter((t) => t.kind === 'analytique');

	it('chaque fiche est complète : groupe, mouvement, pesanteur, substitutions, source', () => {
		for (const t of mmt) {
			expect(t.group, t.id).toBeTruthy();
			expect(t.movement, t.id).toBeTruthy();
			expect(t.gravity?.against, t.id).toBeTruthy();
			expect(t.gravity?.facilitated, t.id).toBeTruthy();
			expect(t.substitutions, t.id).toBeTruthy();
		}
	});

	it('les sources du testing analytique sont aussi dans refs.js, mot pour mot', () => {
		const refs = new Set(Object.values(REF));
		for (const key of new Set(mmt.flatMap((t) => t.sources)))
			expect(refs.has(TEST_SOURCES[key]), key).toBe(true);
	});

	it('les liens « Voir aussi » mènent à des fiches existantes', () => {
		for (const t of CLINICAL_TESTS)
			for (const id of t.related ?? []) expect(testById(id), `${t.id} → ${id}`).toBeDefined();
	});

	it('couvre les grands groupes demandés par Nathan', () => {
		const groups = muscleGroups(mmt);
		for (const g of [
			'Abducteurs de l’épaule',
			'Rotateurs de l’épaule',
			'Fléchisseurs du coude',
			'Extenseurs du coude',
			'Pronateurs et supinateurs',
			'Extenseurs du poignet',
			'Fléchisseurs du poignet',
			'Préhension',
			'Fléchisseurs de hanche',
			'Extenseurs de hanche',
			'Abducteurs de hanche',
			'Adducteurs de hanche',
			'Rotateurs de hanche',
			'Quadriceps',
			'Ischio-jambiers',
			'Triceps sural',
			'Releveurs de la cheville',
			'Fléchisseurs du cou',
			'Extenseurs du cou',
			'Fléchisseurs du tronc',
			'Extenseurs du tronc'
		])
			expect(groups, g).toContain(g);
	});

	it('filtre par groupe musculaire', () => {
		const r = filterTests(CLINICAL_TESTS, { ...none, group: 'Préhension' });
		expect(r.map((t) => t.id).sort()).toEqual([
			'analytique-force-poigne',
			'analytique-pince-laterale'
		]);
	});
});

describe('recherche et filtres', () => {
	it('sans filtre : tout', () => {
		expect(filterTests(CLINICAL_TESTS, none)).toHaveLength(CLINICAL_TESTS.length);
	});

	it('par muscle, sans accents ni majuscules', () => {
		const r = filterTests(CLINICAL_TESTS, { ...none, query: 'TIBIAL anterieur' });
		expect(r.map((t) => t.id).sort()).toEqual([
			'analytique-tibial-anterieur',
			'moteur-l4-releveurs-cheville'
		]);
	});

	it('par racine : moteur, sensibilité et réflexe de L4', () => {
		const r = filterTests(CLINICAL_TESTS, { ...none, root: 'L4' }).map((t) => t.kind);
		expect(r.sort()).toEqual(['analytique', 'moteur', 'reflexe', 'sensibilite']);
	});

	it('type et région se combinent', () => {
		const r = filterTests(CLINICAL_TESTS, { ...none, kind: 'reflexe', region: 'membre_superieur' });
		expect(r).toHaveLength(3);
		expect(r.every((t) => t.kind === 'reflexe' && t.region === 'membre_superieur')).toBe(true);
	});

	it('rangement par région puis type, de haut en bas ; mesures de suivi à la fin', () => {
		const sorted = sortTests(CLINICAL_TESTS);
		expect(sorted[0].id).toBe('analytique-deltoide-moyen');
		expect(sorted.at(-1)?.kind).toBe('suivi');
		for (const region of TEST_REGIONS)
			for (const kind of ['moteur', 'sensibilite', 'reflexe'] as const) {
				const ranks = sorted
					.filter((t) => t.region === region && t.kind === kind)
					.map((t) => ROOTS.indexOf(t.roots[0]));
				expect(ranks, `${region} ${kind}`).toEqual([...ranks].sort((a, b) => a - b));
			}
	});

	it('message du nombre de résultats', () => {
		expect(resultStatus(29, 29)).toBe('29 tests.');
		expect(resultStatus(0, 29)).toBe('Aucun test ne correspond.');
		expect(resultStatus(3, 29)).toBe('3 tests sur 29.');
	});
});
