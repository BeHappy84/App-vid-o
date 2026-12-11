import { describe, expect, it } from 'vitest';
import { EMPTY_FILTERS, filterExercises } from './exercise-filter.ts';
import type { Exercise } from './types.ts';

const ex = (o: Partial<Exercise>) =>
	({
		title: '',
		slug: '',
		body_areas: [],
		type: 'mobilite',
		equipment: [],
		level: 1,
		status: 'valide',
		...o
	}) as Exercise;

const list = [
	ex({
		title: 'Pont fessier',
		slug: 'pont-fessier',
		body_areas: ['hanche'],
		type: 'renforcement',
		equipment: ['tapis'],
		muscles: 'Grand fessier, ischio-jambiers'
	}),
	ex({
		title: 'Élévation jambe tendue',
		slug: 'elevation',
		body_areas: ['genou'],
		type: 'renforcement',
		level: 2
	}),
	ex({ title: 'Flexion genou', slug: 'flexion', body_areas: ['genou'], status: 'a_valider' })
];

describe('filtres de la bibliothèque', () => {
	it('sans filtre, renvoie tout', () => {
		expect(filterExercises(list, EMPTY_FILTERS)).toHaveLength(3);
	});

	it('cherche sans tenir compte des accents ni de la casse', () => {
		expect(
			filterExercises(list, { ...EMPTY_FILTERS, text: 'ELEVATION' }).map((e) => e.slug)
		).toEqual(['elevation']);
	});

	it('cherche aussi dans les muscles travaillés', () => {
		expect(filterExercises(list, { ...EMPTY_FILTERS, text: 'ischio' }).map((e) => e.slug)).toEqual([
			'pont-fessier'
		]);
	});

	it('combine zone, type, niveau, matériel et statut', () => {
		const f = { ...EMPTY_FILTERS, area: 'genou' as const };
		expect(filterExercises(list, f)).toHaveLength(2);
		expect(filterExercises(list, { ...f, type: 'renforcement' as const })).toHaveLength(1);
		expect(filterExercises(list, { ...f, level: 2 })).toHaveLength(1);
		expect(filterExercises(list, { ...f, status: 'a_valider' as const })).toHaveLength(1);
		expect(filterExercises(list, { ...EMPTY_FILTERS, equipment: 'tapis' as const })).toHaveLength(
			1
		);
	});
});
