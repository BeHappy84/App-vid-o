import { describe, expect, it } from 'vitest';
import {
	DYSPNEA_LEVELS,
	breathingSeries,
	breathingSummary,
	formatEndMeasures,
	isValidSpo2,
	parseSpo2,
	validateBreathingSettings
} from './breathing.ts';
import { levelLabel } from './effort.ts';
import type { Session } from './types.ts';

const session = (performed_at: string, dyspnea: string, spo2: number) =>
	({ performed_at, dyspnea, spo2 }) as Session;

describe('échelle d’essoufflement (Borg sur 10)', () => {
	it('11 niveaux, libellés aux repères, « entre … et … » ailleurs', () => {
		expect(DYSPNEA_LEVELS).toHaveLength(11);
		expect(DYSPNEA_LEVELS[0].spoken).toBe('0 sur 10, pas du tout');
		expect(levelLabel(DYSPNEA_LEVELS, 6)).toBe('entre fort et très fort');
		expect(DYSPNEA_LEVELS[10].label).toBe('Maximal');
	});
});

describe('saturation tapée par le patient', () => {
	it('vide = pas de mesure ; hors 70-100 ou mal écrite = erreur à corriger', () => {
		expect(parseSpo2('')).toBeNull();
		expect(parseSpo2(' 94 ')).toBe(94);
		expect(parseSpo2('94 %')).toBe(94);
		expect(parseSpo2('100')).toBe(100);
		for (const bad of ['69', '101', '9.5', 'abc', '-90']) expect(parseSpo2(bad)).toBeNaN();
		expect(isValidSpo2(Number.NaN)).toBe(false);
	});
});

describe('réglages du kiné', () => {
	const base = { ask_dyspnea: true, dyspnea_alert: 0, ask_spo2: true, spo2_alert: 0 };
	it('0 = pas d’alerte ; bornes ; seuil sans demande refusé', () => {
		expect(validateBreathingSettings(base)).toEqual({});
		expect(validateBreathingSettings({ ...base, dyspnea_alert: 10, spo2_alert: 70 })).toEqual({});
		expect(validateBreathingSettings({ ...base, dyspnea_alert: 11 }).dyspnea_alert).toMatch(
			/Entre 1 et 10/
		);
		expect(validateBreathingSettings({ ...base, spo2_alert: 60 }).spo2_alert).toMatch(
			/Entre 70 et 99/
		);
		expect(
			validateBreathingSettings({ ...base, ask_spo2: false, spo2_alert: 90 }).spo2_alert
		).toMatch(/Coche/);
	});
});

describe('suivi pour le kiné', () => {
	const sessions = [
		session('2026-12-10 09:00:00.000Z', '3', 95),
		session('2026-12-08 09:00:00.000Z', '', 0), // rien noté : ignorée
		session('2026-12-12 09:00:00.000Z', '5', 0),
		session('2026-12-09 09:00:00.000Z', '', 91)
	];

	it('série chronologique, valeurs manquantes à null', () => {
		const points = breathingSeries(sessions);
		expect(points.map((p) => [p.label, p.dyspnea, p.spo2])).toEqual([
			['09/12', null, 91],
			['10/12', 3, 95],
			['12/12', 5, null]
		]);
	});

	it('résumé factuel, sans jugement', () => {
		const text = breathingSummary(breathingSeries(sessions), { dyspnea_alert: 6, spo2_alert: 0 });
		expect(text).toBe(
			'3 séance(s) avec ces mesures. Dernier essoufflement : 5/10 (le 12/12). ' +
				'Dernière saturation : 95 % (le 10/12), plus basse : 91 %. ' +
				"Seuil d'essoufflement : 6/10. Pas de seuil de saturation."
		);
		expect(breathingSummary([], { dyspnea_alert: 0, spo2_alert: 0 })).toBe(
			'Aucun essoufflement ni saturation notés.'
		);
	});
});

describe('mesures de fin en texte court', () => {
	it('seulement ce qui a été noté, dans un ordre fixe', () => {
		const s = (heart_rate: number, dyspnea: string, spo2: number) => ({
			heart_rate,
			dyspnea,
			spo2
		});
		expect(formatEndMeasures(s(118, '4', 93))).toBe(
			'FC 118/min · essoufflement 4/10 · saturation 93 %'
		);
		expect(formatEndMeasures(s(0, '0', 0))).toBe('essoufflement 0/10');
		expect(formatEndMeasures(s(0, '', 0))).toBe('');
		expect(formatEndMeasures(s(102, '', 0), 'Pouls')).toBe('Pouls 102/min');
	});
});
