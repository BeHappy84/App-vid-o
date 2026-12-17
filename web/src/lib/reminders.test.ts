import { describe, expect, it } from 'vitest';
import {
	ALL_REMINDER_IDS,
	DATED_REMINDER_IDS,
	MAX_DATED_REMINDERS,
	planReminders,
	pauseReminderNote,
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

describe('rappels pendant une pause datée du kiné (A11)', () => {
	const DAILY: ReminderSettings = { enabled: true, time: '18:00', days: [1, 2, 3, 4, 5, 6, 7] };
	// Jeudi 17 décembre 2026, 10 h (heure du téléphone).
	const NOW = new Date(2026, 11, 17, 10, 0);
	const day = (d: Date) =>
		`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

	it('sans pause, pause finie ou lointaine : rappels hebdomadaires habituels', () => {
		expect(planReminders(DAILY, null, NOW).mode).toBe('weekly');
		expect(planReminders(DAILY, { start: '2026-12-01', end: '2026-12-16' }, NOW).mode).toBe(
			'weekly'
		);
		expect(planReminders(DAILY, { start: '2027-03-01', end: '2027-03-10' }, NOW).mode).toBe(
			'weekly'
		);
	});

	it('rappels désactivés : rien, même avec une pause', () => {
		const plan = planReminders(
			{ ...DAILY, enabled: false },
			{ start: '2026-12-20', end: '2026-12-27' },
			NOW
		);
		expect(plan).toEqual({ mode: 'weekly', weekly: [] });
	});

	it('pause à venir : rappels jusqu’à la veille, silence pendant, reprise le lendemain', () => {
		const plan = planReminders(DAILY, { start: '2026-12-20', end: '2026-12-27' }, NOW);
		expect(plan.mode).toBe('dated');
		if (plan.mode !== 'dated') return;
		const days = plan.dated.map((r) => day(r.at));
		expect(days.slice(0, 4)).toEqual(['2026-12-17', '2026-12-18', '2026-12-19', '2026-12-28']);
		expect(days.some((d) => d >= '2026-12-20' && d <= '2026-12-27')).toBe(false);
		expect(plan.dated.every((r) => r.at.getHours() === 18 && r.at.getMinutes() === 0)).toBe(true);
	});

	it('pas de rappel déjà passé aujourd’hui', () => {
		const evening = new Date(2026, 11, 17, 19, 0);
		const plan = planReminders(DAILY, { start: '2026-12-17', end: '2026-12-20' }, evening);
		if (plan.mode !== 'dated') throw new Error('plan daté attendu');
		expect(day(plan.dated[0].at)).toBe('2026-12-21');
	});

	it('jours choisis seulement, identifiants fixes, au plus 60 (limite d’iOS)', () => {
		const monWed: ReminderSettings = { enabled: true, time: '07:45', days: [1, 3] };
		const plan = planReminders(monWed, { start: '2026-12-17', end: '2026-12-31' }, NOW);
		if (plan.mode !== 'dated') throw new Error('plan daté attendu');
		expect(plan.dated.every((r) => [1, 3].includes(r.at.getDay()))).toBe(true);
		expect(day(plan.dated[0].at)).toBe('2027-01-04'); // premier lundi après la pause
		// Fenêtre : 8 semaines après la pause → 16 rappels (lundi et mercredi).
		expect(plan.dated).toHaveLength(16);
		expect(plan.dated.map((r) => r.id)).toEqual(DATED_REMINDER_IDS.slice(0, 16));
		// Tous les jours, pause dans 8 jours : 8 + 56 rappels possibles → plafonné à 60.
		const daily = planReminders(DAILY, { start: '2026-12-25', end: '2026-12-31' }, NOW);
		if (daily.mode !== 'dated') throw new Error('plan daté attendu');
		expect(daily.dated).toHaveLength(MAX_DATED_REMINDERS);
	});

	it('changement d’heure (29 mars 2027) : le rappel reste à 18 h', () => {
		const march = new Date(2027, 2, 25, 9, 0);
		const plan = planReminders(DAILY, { start: '2027-03-26', end: '2027-03-27' }, march);
		if (plan.mode !== 'dated') throw new Error('plan daté attendu');
		const afterSwitch = plan.dated.filter((r) => day(r.at) >= '2027-03-28');
		expect(afterSwitch.slice(0, 3).every((r) => r.at.getHours() === 18)).toBe(true);
	});
});

describe('message de l’écran des rappels pendant une pause (A11)', () => {
	const NOW = new Date(2026, 11, 17, 10, 0);
	it('pause en cours ou à venir : dit pourquoi ça se tait et quand ça reprend', () => {
		expect(pauseReminderNote({ start: '2026-12-20', end: '2026-12-27' }, NOW)).toBe(
			'Ton kiné a mis ton programme en pause du 20 décembre au 27 décembre : tes rappels se taisent pendant ces jours et reprennent le lundi 28 décembre.'
		);
	});
	it('pas de pause ou pause finie : rien', () => {
		expect(pauseReminderNote(null, NOW)).toBeNull();
		expect(pauseReminderNote({ start: '2026-12-01', end: '2026-12-16' }, NOW)).toBeNull();
	});
});
