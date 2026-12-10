import { describe, expect, it } from 'vitest';
import {
	adherenceLevel,
	exerciseAdherence,
	formatPercent,
	overallAdherence,
	weeklyAdherence
} from './adherence.ts';

const now = new Date('2026-12-10T12:00:00Z');
const daysAgo = (n: number) => new Date(now.getTime() - n * 24 * 3600 * 1000);

describe('assiduité sur 7 jours', () => {
	it('rapporte les séances des 7 derniers jours à l’objectif hebdomadaire', () => {
		expect(weeklyAdherence([daysAgo(1), daysAgo(3)], 3, now)).toBeCloseTo(2 / 3);
	});

	it('ignore les séances de plus de 7 jours', () => {
		expect(weeklyAdherence([daysAgo(1), daysAgo(8), daysAgo(20)], 2, now)).toBe(0.5);
	});

	it('est plafonnée à 100 %', () => {
		expect(weeklyAdherence([daysAgo(1), daysAgo(2), daysAgo(3), daysAgo(4)], 3, now)).toBe(1);
	});

	it('vaut 0 sans séance, null sans objectif', () => {
		expect(weeklyAdherence([], 3, now)).toBe(0);
		expect(weeklyAdherence([daysAgo(1)], 0, now)).toBeNull();
	});
});

describe('assiduité depuis le début', () => {
	it('rapporte les séances aux semaines écoulées', () => {
		// 14 jours = 2 semaines × 3 séances = 6 prévues ; 3 réalisées → 50 %.
		const sessions = [daysAgo(1), daysAgo(5), daysAgo(9)];
		expect(overallAdherence(sessions, 3, daysAgo(14), now)).toBeCloseTo(0.5);
	});

	it('compte au moins une semaine au début du programme', () => {
		expect(overallAdherence([daysAgo(1)], 2, daysAgo(2), now)).toBe(0.5);
	});

	it('ignore les séances antérieures au début du programme', () => {
		expect(overallAdherence([daysAgo(20)], 1, daysAgo(7), now)).toBe(0);
	});

	it('est plafonnée à 100 % et null si le programme n’a pas commencé', () => {
		expect(overallAdherence([daysAgo(1), daysAgo(2), daysAgo(3)], 1, daysAgo(7), now)).toBe(1);
		expect(overallAdherence([], 3, new Date(now.getTime() + 1000), now)).toBeNull();
	});
});

describe('assiduité par exercice', () => {
	it('rapporte les fois « fait » au nombre de séances', () => {
		expect(exerciseAdherence(3, 4)).toBe(0.75);
		expect(exerciseAdherence(0, 0)).toBeNull();
	});
});

describe('pastille', () => {
	it('suit les seuils 80 % / 50 % (sur la valeur arrondie affichée)', () => {
		expect(adherenceLevel(0.8)).toBe('good');
		expect(adherenceLevel(0.796)).toBe('good'); // affiché 80 %
		expect(adherenceLevel(0.79)).toBe('medium');
		expect(adherenceLevel(0.5)).toBe('medium');
		expect(adherenceLevel(0.49)).toBe('low');
	});

	it('formate en pourcentage', () => {
		expect(formatPercent(2 / 3)).toBe('67 %');
		expect(formatPercent(null)).toBe('—');
	});
});
