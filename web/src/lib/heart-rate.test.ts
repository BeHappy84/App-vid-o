import { describe, expect, it } from 'vitest';
import type { Session } from './types.ts';
import {
	heartRateSeries,
	heartRateSummary,
	parseHeartRate,
	targetShort,
	targetText,
	validateHeartRateSettings
} from './heart-rate.ts';

describe('fréquence cardiaque de fin (B11)', () => {
	it('lit la saisie du patient : vide = rien, faute de frappe = invalide', () => {
		expect(parseHeartRate('')).toBeNull();
		expect(parseHeartRate('  ')).toBeNull();
		expect(parseHeartRate(' 112 ')).toBe(112);
		expect(parseHeartRate('30')).toBe(30);
		expect(parseHeartRate('250')).toBe(250);
		for (const bad of ['29', '251', '11 2', '112.5', '-90', 'cent']) {
			expect(parseHeartRate(bad), bad).toBeNaN();
		}
	});

	it('montre la fourchette du kiné telle quelle, sans rien calculer', () => {
		expect(targetText(100, 120)).toBe('Ton kiné vise entre 100 et 120 battements par minute.');
		expect(targetText(0, 120)).toBe('Ton kiné vise au plus 120 battements par minute.');
		expect(targetText(100, 0)).toBe('Ton kiné vise au moins 100 battements par minute.');
		expect(targetText(0, 0)).toBe('');
		expect(targetShort(100, 120)).toBe('100 à 120/min');
		expect(targetShort(0, 0)).toBe('');
	});

	it('vérifie les réglages du kiné', () => {
		const base = { ask_heart_rate: true, hr_target_min: 0, hr_target_max: 0, hr_alert: 0 };
		expect(validateHeartRateSettings(base)).toEqual({});
		expect(
			validateHeartRateSettings({ ...base, hr_target_min: 100, hr_target_max: 120, hr_alert: 130 })
		).toEqual({});
		expect(validateHeartRateSettings({ ...base, hr_target_min: 20 }).hr_target_min).toMatch(/30/);
		expect(validateHeartRateSettings({ ...base, hr_alert: 300 }).hr_alert).toMatch(/250/);
		expect(
			validateHeartRateSettings({ ...base, hr_target_min: 130, hr_target_max: 110 }).hr_target_max
		).toMatch(/au-dessus du bas/);
		expect(
			validateHeartRateSettings({ ...base, ask_heart_rate: false, hr_alert: 130 }).hr_alert
		).toMatch(/Coche/);
	});
});

describe('série et résumé de FC (B11)', () => {
	const s = (performed_at: string, heart_rate: number, effort_rpe = '') =>
		({ performed_at, heart_rate, effort_rpe }) as Session;

	it('seulement les séances avec une FC, dans l’ordre, avec l’effort de la séance', () => {
		const points = heartRateSeries([
			s('2026-12-12 17:00:00.000Z', 126),
			s('2026-12-10 17:00:00.000Z', 112, '4'),
			s('2026-12-11 17:00:00.000Z', 0, '5')
		]);
		expect(points.map((p) => [p.label, p.heartRate, p.effort])).toEqual([
			['10/12', 112, 4],
			['12/12', 126, null]
		]);
	});

	it('résumé neutre (aucun « trop » ni « bien »)', () => {
		const points = heartRateSeries([
			s('2026-12-10 17:00:00.000Z', 112),
			s('2026-12-12 17:00:00.000Z', 126)
		]);
		const text = heartRateSummary(points, {
			hr_target_min: 100,
			hr_target_max: 120,
			hr_alert: 130
		});
		expect(text).toBe(
			'2 séance(s) avec la FC de fin. Dernière : 126/min (le 12/12). Plus basse : 112/min, ' +
				"plus haute : 126/min. Fourchette visée : 100 à 120/min. Seuil d'alerte : 130/min."
		);
		expect(text).not.toMatch(/trop|bien|normal|anormal/i);
		expect(heartRateSummary([], { hr_target_min: 0, hr_target_max: 0, hr_alert: 0 })).toBe(
			'Aucune fréquence cardiaque notée.'
		);
	});
});
