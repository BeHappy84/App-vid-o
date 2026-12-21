import { describe, expect, it } from 'vitest';
import { formatDosage, formatRest, formatSetsDone, moveItem } from './program-items.ts';

describe('dosage', () => {
	it('affiche séries × répétitions, maintien, ou les deux', () => {
		expect(formatDosage({ sets: 3, reps: 10, hold_seconds: 0, rest_seconds: 0 })).toBe(
			'3 séries × 10 répétitions'
		);
		expect(formatDosage({ sets: 1, reps: 0, hold_seconds: 20, rest_seconds: 0 })).toBe(
			'1 série × 20 s de maintien'
		);
		expect(formatDosage({ sets: 2, reps: 8, hold_seconds: 5, rest_seconds: 0 })).toBe(
			'2 séries × 8 rép. (maintien 5 s)'
		);
	});

	it('affiche le repos', () => {
		expect(formatRest(0)).toBe('pas de repos');
		expect(formatRest(45)).toBe('repos 45 s');
		expect(formatRest(90)).toBe('repos 1 min 30 s');
		expect(formatRest(120)).toBe('repos 2 min');
	});
});

describe('réordonnancement', () => {
	it('déplace un élément vers le haut ou le bas', () => {
		expect(moveItem(['a', 'b', 'c'], 2, -1)).toEqual(['a', 'c', 'b']);
		expect(moveItem(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c']);
	});

	it('ne fait rien aux extrémités et ne modifie pas la liste d’origine', () => {
		const list = ['a', 'b'];
		expect(moveItem(list, 0, -1)).toEqual(['a', 'b']);
		expect(moveItem(list, 1, 1)).toEqual(['a', 'b']);
		expect(list).toEqual(['a', 'b']);
	});
});

describe('séries ou intervalles faits (D16)', () => {
	it('le mot suit la nature de l’exercice', () => {
		expect(formatSetsDone(3, { work_seconds: 0 })).toBe('3 séries');
		expect(formatSetsDone(1, {})).toBe('1 série');
		expect(formatSetsDone(0, undefined)).toBe('0 série');
		expect(formatSetsDone(6, { work_seconds: 120 })).toBe('6 intervalles');
		expect(formatSetsDone(1, { work_seconds: 120 })).toBe('1 intervalle');
	});
});
