process.env.TZ = 'Europe/Paris';

import { describe, expect, it } from 'vitest';
import { validateDraft, type ProgramFields } from './program-draft.ts';
import {
	formatPauseDay,
	isDayInPause,
	isPausedOn,
	kinePauseSummary,
	nextDay,
	patientPauseMessage,
	pauseStatus,
	pauseToPb,
	programPause,
	validatePause
} from './program-pause.ts';

const pb = (day: string) => `${day} 00:00:00.000Z`;
const pause = programPause({
	pause_start: pb('2026-12-20'),
	pause_end: pb('2026-12-27'),
	pause_note: ' Repos jusqu’à la consultation '
});

describe('lecture de la pause', () => {
	it('dates PocketBase → jours du calendrier, message nettoyé', () => {
		expect(pause).toEqual({
			start: '2026-12-20',
			end: '2026-12-27',
			note: 'Repos jusqu’à la consultation'
		});
	});

	it('absente, incomplète ou incohérente : pas de pause', () => {
		expect(programPause({})).toBeNull();
		expect(programPause({ pause_start: pb('2026-12-20'), pause_end: '' })).toBeNull();
		expect(programPause({ pause_start: pb('2026-12-27'), pause_end: pb('2026-12-20') })).toBeNull();
	});

	it('un seul jour de pause est valide', () => {
		expect(
			programPause({ pause_start: pb('2026-12-20'), pause_end: pb('2026-12-20') })
		).not.toBeNull();
	});
});

describe('état de la pause', () => {
	it('à venir, en cours (premier et dernier jour inclus), finie', () => {
		const p = pause!;
		expect(pauseStatus(p, '2026-12-19')).toBe('a_venir');
		expect(pauseStatus(p, '2026-12-20')).toBe('en_cours');
		expect(pauseStatus(p, '2026-12-27')).toBe('en_cours');
		expect(pauseStatus(p, '2026-12-28')).toBe('finie');
		expect(isDayInPause('2026-12-24', p)).toBe(true);
		expect(isDayInPause('2026-12-28', p)).toBe(false);
		expect(isDayInPause('2026-12-24', null)).toBe(false);
	});

	it('le jour compte à l’heure du téléphone (Paris), pas en UTC', () => {
		// 27/12 à 23 h 30 à Paris = 22 h 30 UTC : encore en pause.
		expect(isPausedOn(pause, new Date(2026, 11, 27, 23, 30))).toBe(true);
		// 28/12 à 0 h 30 à Paris = 27/12 23 h 30 UTC : la pause est finie ici.
		expect(isPausedOn(pause, new Date(2026, 11, 28, 0, 30))).toBe(false);
		expect(isPausedOn(null, new Date(2026, 11, 24))).toBe(false);
	});
});

describe('textes', () => {
	it('jours écrits en toutes lettres, lendemain calculé (fin d’année comprise)', () => {
		expect(formatPauseDay('2026-12-27')).toBe('dimanche 27 décembre');
		expect(formatPauseDay('2026-12-27', false)).toBe('27 décembre');
		expect(nextDay('2026-12-31')).toBe('2027-01-01');
		expect(nextDay('2028-02-28')).toBe('2028-02-29');
	});

	it('patient : pause en cours, à venir, finie', () => {
		expect(patientPauseMessage(pause, new Date(2026, 11, 22, 10))).toBe(
			'Ton kiné a mis ton programme en pause jusqu’au dimanche 27 décembre inclus. Reprise le lundi 28 décembre.'
		);
		expect(patientPauseMessage(pause, new Date(2026, 11, 18, 10))).toBe(
			'Ton kiné a prévu une pause de ton programme du 20 décembre au 27 décembre.'
		);
		expect(patientPauseMessage(pause, new Date(2026, 11, 28, 10))).toBeNull();
		expect(patientPauseMessage(null, new Date(2026, 11, 22))).toBeNull();
	});

	it('kiné : résumé avec l’état écrit en mots', () => {
		expect(kinePauseSummary(pause, new Date(2026, 11, 22))).toBe(
			'Pause du 20 décembre au 27 décembre (en cours)'
		);
		expect(kinePauseSummary(pause, new Date(2027, 0, 5))).toBe(
			'Pause du 20 décembre au 27 décembre (terminée)'
		);
	});
});

describe('saisie du kiné', () => {
	it('deux dates ou aucune ; fin après début ; message ≤ 200 caractères', () => {
		expect(validatePause('', '', '')).toEqual({});
		expect(validatePause('2026-12-20', '2026-12-27', 'Repos')).toEqual({});
		expect(validatePause('2026-12-20', '', '')).toHaveProperty('pause_end');
		expect(validatePause('', '2026-12-27', '')).toHaveProperty('pause_start');
		expect(validatePause('2026-12-27', '2026-12-20', '')).toHaveProperty('pause_end');
		expect(validatePause('', '', 'Repos')).toHaveProperty('pause_start');
		expect(validatePause('2026-12-20', '2026-12-27', 'x'.repeat(201))).toHaveProperty('pause_note');
	});

	it('valeurs enregistrées : tout vide sans dates', () => {
		expect(pauseToPb('2026-12-20', '2026-12-27', ' Repos ')).toEqual({
			pause_start: pb('2026-12-20'),
			pause_end: pb('2026-12-27'),
			pause_note: 'Repos'
		});
		expect(pauseToPb('', '', 'Repos')).toEqual({ pause_start: '', pause_end: '', pause_note: '' });
	});

	it('branchée dans la validation du programme', () => {
		const fields: ProgramFields = {
			title: 'Genou',
			goal: '',
			start_date: pb('2026-12-01'),
			end_date: '',
			active: true,
			sessions_per_week: 3,
			pain_threshold: 6,
			auto_pause_on_pain: true,
			inactivity_days_alert: 4,
			effort_threshold: 0,
			activity_goal_minutes: 0,
			pause_start: pb('2026-12-27'),
			pause_end: pb('2026-12-20'),
			pause_note: '',
			ask_heart_rate: false,
			hr_target_min: 0,
			hr_target_max: 0,
			hr_alert: 0,
			ask_dyspnea: false,
			dyspnea_alert: 0,
			ask_spo2: false,
			spo2_alert: 0,
			safety_note: ''
		};
		expect(Object.keys(validateDraft(fields, []).program)).toEqual(['pause_end']);
		expect(validateDraft({ ...fields, pause_end: pb('2026-12-30') }, []).program).toEqual({});
	});
});
