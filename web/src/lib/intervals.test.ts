import { describe, expect, it } from 'vitest';
import {
	activeCount,
	announcePhase,
	announceSoon,
	easyIntervals,
	formatClock,
	formatIntervals,
	intervalPlan,
	isIntervalItem,
	planSeconds,
	stateAt
} from './intervals.ts';

const dosage = {
	sets: 6,
	rest_seconds: 120,
	work_seconds: 180,
	warmup_minutes: 5,
	cooldown_minutes: 5
};

describe('intervalPlan', () => {
	it('échauffement, 6 × (actif, récup) sans récup finale, retour au calme', () => {
		const plan = intervalPlan(dosage);
		expect(plan.map((p) => p.kind)).toEqual([
			'echauffement',
			...Array.from({ length: 5 }, () => ['actif', 'recup']).flat(),
			'actif',
			'retour'
		]);
		expect(activeCount(plan)).toBe(6);
		// 5 + 6×3 + 5×2 + 5 = 38 minutes.
		expect(planSeconds(plan)).toBe(38 * 60);
	});

	it('étapes à 0 absentes ; pas de durée active = pas de fractionné', () => {
		expect(
			intervalPlan({ ...dosage, warmup_minutes: 0, cooldown_minutes: 0, rest_seconds: 0 })
		).toEqual(
			Array.from({ length: 6 }, (_, i) => ({ kind: 'actif', seconds: 180, interval: i + 1 }))
		);
		expect(isIntervalItem({ work_seconds: 0 })).toBe(false);
		expect(isIntervalItem({ work_seconds: 30 })).toBe(true);
		expect(isIntervalItem({})).toBe(false);
	});
});

describe('stateAt', () => {
	const plan = intervalPlan(dosage);
	it('suit le déroulé seconde par seconde', () => {
		expect(stateAt(plan, 0)).toEqual({ index: 0, remaining: 300, activeDone: 0, done: false });
		expect(stateAt(plan, 299.5)).toMatchObject({ index: 0, remaining: 1 });
		expect(stateAt(plan, 300)).toMatchObject({ index: 1, remaining: 180, activeDone: 0 });
		// Après le 1er actif : récupération, 1 intervalle fait.
		expect(stateAt(plan, 480)).toMatchObject({ index: 2, remaining: 120, activeDone: 1 });
	});

	it('fin : tous les intervalles faits', () => {
		expect(stateAt(plan, planSeconds(plan))).toEqual({
			index: plan.length,
			remaining: 0,
			activeDone: 6,
			done: true
		});
	});
});

describe('textes', () => {
	it('dosage lisible et chrono', () => {
		expect(formatIntervals(dosage)).toBe(
			'6 × (3 min actif / 2 min récup) · échauffement 5 min · retour au calme 5 min'
		);
		expect(
			formatIntervals({
				...dosage,
				rest_seconds: 0,
				warmup_minutes: 0,
				cooldown_minutes: 0,
				work_seconds: 90
			})
		).toBe('6 × 1 min 30 s actif');
		expect(formatClock(180)).toBe('03:00');
		expect(formatClock(9.2)).toBe('00:10');
	});

	it('la voix dit l’étape, sans fixer d’intensité', () => {
		const plan = intervalPlan(dosage);
		expect(announcePhase(plan, 0)).toBe('Échauffement, 5 minutes.');
		expect(announcePhase(plan, 1)).toBe(
			'Actif, intervalle 1 sur 6, 3 minutes. À l’intensité indiquée par ton kiné.'
		);
		expect(announcePhase(plan, 2)).toBe('Récupération, 2 minutes.');
		expect(announcePhase(plan, plan.length)).toMatch(/terminé/);
		expect(announceSoon(plan, 1)).toBe('Dans 10 secondes : récupération.');
		expect(announceSoon(plan, plan.length - 1)).toBeNull();
		// Aucun chiffre d'intensité inventé (pas de « % », pas de « Borg », pas de « pulsations »).
		const all = plan.map((_, i) => announcePhase(plan, i)).join(' ');
		expect(all).not.toMatch(/%|borg|pulsation|battement|fréquence/i);
	});
});

describe('easyIntervals (lecture facile)', () => {
	it('phrases courtes dans l’ordre, intensité renvoyée au kiné', () => {
		expect(easyIntervals(dosage)).toEqual([
			'D’abord, échauffe-toi 5 minutes.',
			'Puis 6 fois : 3 minutes d’effort, puis 2 minutes de récupération.',
			'Pour finir, retour au calme 5 minutes.',
			'L’intensité : celle indiquée par ton kiné.'
		]);
	});

	it('sans échauffement ni récupération', () => {
		expect(
			easyIntervals({
				sets: 4,
				rest_seconds: 0,
				work_seconds: 60,
				warmup_minutes: 0,
				cooldown_minutes: 0
			})
		).toEqual(['4 fois : 1 minute d’effort.', 'L’intensité : celle indiquée par ton kiné.']);
	});
});
