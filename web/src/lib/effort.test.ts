import { describe, expect, it } from 'vitest';
import {
	EFFORT_LEVELS,
	effortField,
	effortLabel,
	effortSeries,
	formatEffortDuration,
	isEffortAtThreshold,
	measuredDuration,
	parseEffort,
	sessionLoad,
	stepDuration,
	weeklyLoad
} from './effort.ts';
import type { Session } from './types.ts';

const session = (performed: Date, effort: string, duration: number) =>
	({
		id: performed.toISOString(),
		performed_at: performed.toISOString().replace('T', ' '),
		effort_rpe: effort,
		duration_minutes: duration
	}) as Session;

describe('échelle CR10 (libellés de Foster 2001)', () => {
	it('11 niveaux, chacun lisible par un lecteur d’écran', () => {
		expect(EFFORT_LEVELS).toHaveLength(11);
		expect(EFFORT_LEVELS[0].spoken).toBe('0 sur 10, repos');
		expect(EFFORT_LEVELS[5].label).toBe('Difficile');
		expect(EFFORT_LEVELS[6].label).toBe('');
		expect(EFFORT_LEVELS[6].spoken).toBe('6 sur 10, entre difficile et très difficile');
		expect(EFFORT_LEVELS[9].spoken).toBe('9 sur 10, entre très difficile et maximal');
		EFFORT_LEVELS.forEach((l, i) => expect(l.value).toBe(i));
	});

	it('libellé court, même pour un niveau intermédiaire', () => {
		expect(effortLabel(3)).toBe('Modéré');
		expect(effortLabel(8)).toBe('entre très difficile et maximal');
		expect(effortLabel(11)).toBe('');
	});
});

describe('champ effort_rpe (select "0" … "10")', () => {
	it('distingue 0 de « non renseigné »', () => {
		expect(parseEffort('0')).toBe(0);
		expect(parseEffort('10')).toBe(10);
		expect(parseEffort('')).toBeNull();
		expect(parseEffort(undefined)).toBeNull();
		expect(parseEffort('11')).toBeNull();
		expect(parseEffort('abc')).toBeNull();
	});

	it('refuse une valeur hors échelle à l’envoi', () => {
		expect(effortField(7)).toBe('7');
		expect(() => effortField(11)).toThrow();
		expect(() => effortField(2.5)).toThrow();
	});
});

describe('durée', () => {
	const start = new Date(2026, 11, 10, 18, 0);

	it('mesure arrondie à la minute, au moins 1', () => {
		expect(measuredDuration(start.toISOString(), new Date(2026, 11, 10, 18, 34, 40))).toBe(35);
		expect(measuredDuration(start.toISOString(), new Date(2026, 11, 10, 18, 0, 10))).toBe(1);
	});

	it('pas de proposition si la mesure n’est pas plausible', () => {
		expect(measuredDuration(start.toISOString(), new Date(2026, 11, 10, 22, 0))).toBeNull();
		expect(measuredDuration(start.toISOString(), new Date(2026, 11, 10, 17, 0))).toBeNull();
		expect(measuredDuration(null, start)).toBeNull();
		expect(measuredDuration('pas une date', start)).toBeNull();
	});

	it('boutons − / + : pas de 5 minutes, dans les bornes', () => {
		expect(stepDuration(23, 5)).toBe(25);
		expect(stepDuration(23, -5)).toBe(20);
		expect(stepDuration(25, 5)).toBe(30);
		expect(stepDuration(5, -5)).toBe(1);
		expect(stepDuration(1, -5)).toBe(1);
		expect(stepDuration(600, 5)).toBe(600);
		expect(stepDuration(null, 5)).toBe(35);
	});
});

describe('charge de séance (effort × durée)', () => {
	it('se calcule seulement si effort et durée sont connus', () => {
		expect(sessionLoad(5, 30)).toBe(150);
		expect(sessionLoad(0, 30)).toBe(0);
		expect(sessionLoad(null, 30)).toBeNull();
		expect(sessionLoad(5, 0)).toBeNull();
	});
});

describe('affichage', () => {
	it('effort et durée, chacun seulement s’il est renseigné', () => {
		expect(formatEffortDuration({ effort_rpe: '6', duration_minutes: 30 })).toBe('6/10 · 30 min');
		expect(formatEffortDuration({ effort_rpe: '0', duration_minutes: 0 })).toBe('0/10');
		expect(formatEffortDuration({ effort_rpe: '', duration_minutes: 30 })).toBe('30 min');
		expect(formatEffortDuration({ effort_rpe: '', duration_minutes: 0 })).toBe('—');
	});
});

describe('seuil d’effort fixé par le kiné', () => {
	it('règle « ≥ », et 0 = pas d’alerte', () => {
		expect(isEffortAtThreshold(7, 7)).toBe(true);
		expect(isEffortAtThreshold(6, 7)).toBe(false);
		expect(isEffortAtThreshold(10, 0)).toBe(false);
		expect(isEffortAtThreshold(null, 5)).toBe(false);
	});
});

describe('suivi pour le kiné', () => {
	const now = new Date(2026, 11, 10, 20, 0); // jeudi
	const sessions = [
		session(new Date(2026, 11, 9, 18, 0), '5', 30), // cette semaine
		session(new Date(2026, 11, 7, 9, 0), '', 0), // ancienne séance, rien de renseigné
		session(new Date(2026, 11, 3, 18, 0), '4', 20), // semaine d'avant
		session(new Date(2026, 11, 1, 18, 0), '6', 0) // effort sans durée
	];

	it('série chronologique, valeurs manquantes gardées vides', () => {
		const points = effortSeries(sessions);
		expect(points.map((p) => p.effort)).toEqual([6, 4, null, 5]);
		expect(points.map((p) => p.duration)).toEqual([null, 20, null, 30]);
		expect(points.map((p) => p.load)).toEqual([null, 80, null, 150]);
	});

	it('charge et minutes par semaine, sans remonter avant le programme', () => {
		const weeks = weeklyLoad(sessions, new Date(2026, 10, 30), now, 8);
		expect(weeks).toHaveLength(2);
		expect(weeks[0]).toMatchObject({ load: 80, minutes: 20, sessions: 2, withLoad: 1 });
		expect(weeks[1]).toMatchObject({ load: 150, minutes: 30, sessions: 2, withLoad: 1 });
		expect(weeks[1].label).toBe('sem. du 07/12');
	});
});
