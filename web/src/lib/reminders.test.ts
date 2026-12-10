import { describe, expect, it } from 'vitest';
import {
	ALL_REMINDER_IDS,
	DEFAULT_REMINDER_SETTINGS,
	REMINDER_TEXT,
	describeReminders,
	formatTime,
	isValidTime,
	parseReminderSettings,
	serializeReminderSettings,
	toCapacitorWeekday,
	validateReminderSettings,
	weeklyReminders,
	type ReminderSettings
} from './reminders.ts';

const settings = (over: Partial<ReminderSettings> = {}): ReminderSettings => ({
	enabled: true,
	time: '18:30',
	days: [1, 3, 5],
	...over
});

describe('heure', () => {
	it('accepte HH:MM sur 24 h seulement', () => {
		for (const ok of ['00:00', '07:05', '18:30', '23:59']) expect(isValidTime(ok)).toBe(true);
		for (const ko of ['24:00', '7:05', '18:60', '18h30', '', '18:30:00'])
			expect(isValidTime(ko)).toBe(false);
	});

	it("s'écrit à la française", () => {
		expect(formatTime('07:05')).toBe('7 h 05');
		expect(formatTime('18:00')).toBe('18 h 00');
	});
});

describe('jours', () => {
	it('convertit le lundi ISO vers le format Capacitor (dimanche = 1)', () => {
		expect(toCapacitorWeekday(1)).toBe(2); // lundi
		expect(toCapacitorWeekday(6)).toBe(7); // samedi
		expect(toCapacitorWeekday(7)).toBe(1); // dimanche
	});
});

describe('notifications à programmer', () => {
	it('une notification hebdomadaire par jour choisi, à la bonne heure', () => {
		expect(weeklyReminders(settings())).toEqual([
			{ id: 7001, weekday: 2, hour: 18, minute: 30 },
			{ id: 7003, weekday: 4, hour: 18, minute: 30 },
			{ id: 7005, weekday: 6, hour: 18, minute: 30 }
		]);
	});

	it('trie et dédoublonne les jours', () => {
		const list = weeklyReminders(settings({ days: [7, 1, 7] }));
		expect(list.map((r) => r.id)).toEqual([7001, 7007]);
		expect(list[1]?.weekday).toBe(1);
	});

	it('aucune notification si les rappels sont désactivés', () => {
		expect(weeklyReminders(settings({ enabled: false }))).toEqual([]);
	});

	it('tous les identifiants possibles sont connus (pour tout annuler)', () => {
		const all = weeklyReminders(settings({ days: [1, 2, 3, 4, 5, 6, 7] })).map((r) => r.id);
		expect(all).toEqual([...ALL_REMINDER_IDS]);
	});

	it('le texte ne contient aucune information de santé', () => {
		const text = `${REMINDER_TEXT.title} ${REMINDER_TEXT.body}`.toLowerCase();
		for (const word of ['douleur', 'genou', 'épaule', 'dos', 'kiné ', 'pathologie'])
			expect(text).not.toContain(word);
	});
});

describe('validation', () => {
	it('exige au moins un jour et une heure quand les rappels sont activés', () => {
		expect(validateReminderSettings(settings({ days: [] }))).toBe('Choisis au moins un jour.');
		expect(validateReminderSettings(settings({ time: '' }))).toBe('Choisis une heure.');
		expect(validateReminderSettings(settings())).toBeNull();
	});

	it('accepte tout réglage quand les rappels sont désactivés', () => {
		expect(validateReminderSettings(settings({ enabled: false, days: [] }))).toBeNull();
	});
});

describe('enregistrement sur le téléphone', () => {
	it('relit ce qui a été écrit', () => {
		const s = settings({ days: [5, 1] });
		expect(parseReminderSettings(serializeReminderSettings(s))).toEqual({
			enabled: true,
			time: '18:30',
			days: [1, 5]
		});
	});

	it('valeur absente ou abîmée → réglages par défaut, rappels DÉSACTIVÉS', () => {
		for (const raw of [
			null,
			'',
			'pas du json',
			'null',
			'{"enabled":true,"time":"25:00","days":[1]}',
			'{"enabled":"oui","time":"18:00","days":[1]}',
			'{"enabled":true,"time":"18:00","days":"lundi"}'
		]) {
			expect(parseReminderSettings(raw)).toEqual(DEFAULT_REMINDER_SETTINGS);
		}
	});

	it('ignore les jours invalides et désactive si plus aucun jour', () => {
		expect(parseReminderSettings('{"enabled":true,"time":"08:00","days":[0,8,2.5]}')).toEqual({
			enabled: false,
			time: '08:00',
			days: []
		});
	});
});

describe('résumé lisible', () => {
	it('décrit les cas courants', () => {
		expect(describeReminders(settings({ days: [1, 2, 3, 4, 5, 6, 7] }))).toBe(
			'Tous les jours à 18 h 30'
		);
		expect(describeReminders(settings({ days: [1, 2, 3, 4, 5] }))).toBe(
			'Du lundi au vendredi à 18 h 30'
		);
		expect(describeReminders(settings())).toBe('Lun, mer et ven à 18 h 30');
		expect(describeReminders(settings({ days: [7] }))).toBe('Dim à 18 h 30');
		expect(describeReminders(settings({ enabled: false }))).toBe('Rappels désactivés');
	});
});
