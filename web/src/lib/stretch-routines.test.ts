/** Étirements et souplesse (D17) : bibliothèque par zone, copie et déroulé des routines. */
import { describe, expect, it } from 'vitest';
import { EXERCISE_LIBRARY } from '../../../scripts/exercise-library.js';
import { PROGRAM_TEMPLATES } from '../../../scripts/program-templates/index.js';
import {
	STRETCH_ZONES,
	groupByZone,
	isRoutine,
	routineDosageText,
	routineFromTemplate,
	routineItemSummary,
	routineMinutes,
	routineShortTitle,
	routineSteps,
	stepSideLabel,
	stepTarget
} from './stretch-routines.ts';
import { BODY_AREAS, type Exercise, type RoutineItem, type TemplateItem } from './types.ts';

const ex = (
	title: string,
	type: 'etirement' | 'mobilite' | 'renforcement',
	body_areas: (typeof BODY_AREAS)[number][],
	level = 1
) => ({ title, type, body_areas, level });

describe('bibliothèque d’étirements par zone', () => {
	const list = [
		ex('Ischio-jambiers', 'etirement', ['genou', 'hanche']),
		ex('Mollet', 'etirement', ['cheville']),
		ex('Cercles de cheville', 'mobilite', ['cheville']),
		ex('Squat', 'renforcement', ['genou'])
	];

	it('chaque zone des fiches a sa rubrique', () => {
		const covered = new Set(STRETCH_ZONES.flatMap((z) => z.areas));
		for (const area of BODY_AREAS) expect(covered.has(area), area).toBe(true);
	});

	it('range les étirements par zone, une fiche dans chacune de ses zones', () => {
		const groups = groupByZone(list);
		expect(groups.map((g) => g.zone.id)).toEqual(['hanche', 'cuisse', 'mollet']);
		expect(groups[0].exercises.map((e) => e.title)).toEqual(['Ischio-jambiers']);
		expect(groups[1].exercises.map((e) => e.title)).toEqual(['Ischio-jambiers']);
	});

	it('jamais de renforcement ; mobilité douce seulement si demandée', () => {
		const all = groupByZone(list).flatMap((g) => g.exercises.map((e) => e.title));
		expect(all).not.toContain('Squat');
		expect(all).not.toContain('Cercles de cheville');
		const withMob = groupByZone(list, { withMobility: true }).find((g) => g.zone.id === 'mollet');
		expect(withMob?.exercises.map((e) => e.title)).toEqual(['Cercles de cheville', 'Mollet']);
	});

	it('filtre une zone', () => {
		expect(groupByZone(list, { zone: 'mollet' }).map((g) => g.zone.id)).toEqual(['mollet']);
	});

	it('la vraie bibliothèque a des étirements dans chaque zone du corps (sauf « tout le corps »)', () => {
		const groups = groupByZone(EXERCISE_LIBRARY as unknown as Exercise[]);
		for (const zone of STRETCH_ZONES.filter((z) => z.id !== 'global'))
			expect(
				groups.find((g) => g.zone.id === zone.id)?.exercises.length ?? 0,
				zone.id
			).toBeGreaterThan(0);
	});
});

describe('routines d’étirement de la bibliothèque (contenu)', () => {
	const routines = PROGRAM_TEMPLATES.filter((t) => isRoutine(t));
	const bySlug = new Map(EXERCISE_LIBRARY.map((e) => [e.slug, e]));

	it('au moins une routine par zone principale', () => {
		expect(routines.length).toBeGreaterThanOrEqual(8);
	});

	it('étirements ou mobilité seulement, côté jamais « à choisir », aucun palier', () => {
		for (const r of routines) {
			for (const it of r.items) {
				const e = bySlug.get(it.exercise);
				expect(e, `${r.slug} : ${it.exercise}`).toBeDefined();
				expect(['etirement', 'mobilite'], `${r.slug} : ${it.exercise}`).toContain(e?.type);
				expect(it.side, `${r.slug} : ${it.exercise}`).not.toBe('a_choisir');
				expect(it.stages, r.slug).toEqual([]);
			}
		}
	});

	it('jamais classée par diagnostic : le titre parle d’une zone du corps', () => {
		for (const r of routines) expect(r.title, r.slug).toMatch(/^Routine d’étirement/);
	});

	it('se copie pour un patient sans perte (toutes les fiches existent)', () => {
		const exercises = EXERCISE_LIBRARY.map((e, i) => ({ id: `ex${i}`, slug: e.slug }));
		for (const r of routines) {
			const copy = routineFromTemplate(r, exercises);
			expect(copy.unknown, r.slug).toEqual([]);
			expect(copy.items).toHaveLength(r.items.length);
		}
	});
});

describe('copie d’une routine pour un patient', () => {
	const item = (exercise: string, side: TemplateItem['side']): TemplateItem => ({
		exercise,
		sets: 2,
		reps: 0,
		hold_seconds: 30,
		rest_seconds: 15,
		load: '',
		side,
		note: 'Doucement',
		stages: [{ week: 3, sets: 3, reps: 0, hold_seconds: 45, rest_seconds: 15, load: '', note: '' }]
	});

	it('identifiants à la place des slugs, consigne gardée, paliers et charge non copiés', () => {
		const copy = routineFromTemplate(
			{
				title: 'Routine',
				items: [item('mollet', 'les_deux'), item('inconnu', 'les_deux'), item('dos', 'sans_objet')]
			},
			[
				{ id: 'id-mollet', slug: 'mollet' },
				{ id: 'id-dos', slug: 'dos' }
			]
		);
		expect(copy.unknown).toEqual(['inconnu']);
		expect(copy.items).toEqual([
			{
				exercise: 'id-mollet',
				sets: 2,
				reps: 0,
				hold_seconds: 30,
				rest_seconds: 15,
				side: 'les_deux',
				note: 'Doucement'
			},
			expect.objectContaining({ exercise: 'id-dos', side: 'sans_objet' })
		]);
	});

	it('« à choisir » devient « des deux côtés » (le patient fait les deux)', () => {
		const copy = routineFromTemplate({ title: 'R', items: [item('mollet', 'a_choisir')] }, [
			{ id: 'a', slug: 'mollet' }
		]);
		expect(copy.items[0].side).toBe('les_deux');
	});
});

describe('déroulé côté patient', () => {
	const items: RoutineItem[] = [
		{
			exercise: 'a',
			sets: 2,
			reps: 0,
			hold_seconds: 30,
			rest_seconds: 15,
			side: 'les_deux',
			note: ''
		},
		{
			exercise: 'b',
			sets: 1,
			reps: 10,
			hold_seconds: 0,
			rest_seconds: 0,
			side: 'sans_objet',
			note: ''
		}
	];

	it('un exercice des deux côtés = côté gauche puis côté droit', () => {
		const steps = routineSteps(items);
		expect(steps.map((s) => [s.exercise, s.side])).toEqual([
			['a', 'gauche'],
			['a', 'droite'],
			['b', null]
		]);
		expect(steps.map((s) => stepSideLabel(s.side))).toEqual(['Côté gauche', 'Côté droit', '']);
	});

	it('dosage en mots simples, au tutoiement', () => {
		expect(routineDosageText(items[0])).toBe('Tiens 30 s, 2 fois');
		expect(routineDosageText(items[1])).toBe('10 fois');
		expect(routineDosageText({ sets: 1, reps: 10, hold_seconds: 5 })).toBe(
			'10 fois, tiens 5 s à chaque fois'
		);
		expect(routineDosageText({ sets: 2, reps: 8, hold_seconds: 0 })).toBe('2 séries de 8');
		expect(routineItemSummary(items[0])).toBe('Tiens 30 s, 2 fois · repos 15 s · de chaque côté');
	});

	it('compteur : maintiens à faire, ou répétitions', () => {
		const [left, , reps] = routineSteps(items);
		expect(stepTarget(left)).toBe(2);
		expect(stepTarget(reps)).toBe(10);
	});

	it('durée estimée : chaque côté, maintiens, répétitions et repos', () => {
		// 2 côtés × (2 × 30 s + 15 s de repos) + 10 × 4 s = 150 + 40 = 190 s → 4 min.
		expect(routineMinutes(items)).toBe(4);
		expect(routineMinutes([])).toBe(1);
	});
});

describe('titre court pour le patient', () => {
	it('retire « Routine d’étirement : » et met une majuscule', () => {
		expect(routineShortTitle('Routine d’étirement : cuisses')).toBe('Cuisses');
		expect(routineShortTitle('Routine d’étirement douce, sur une chaise')).toBe(
			'Routine d’étirement douce, sur une chaise'
		);
		expect(routineShortTitle('Mon titre')).toBe('Mon titre');
	});
});
