process.env.TZ = 'Europe/Paris';

import { describe, expect, it } from 'vitest';
import {
	applyDelta,
	formatMinutes,
	goalText,
	mergeEntries,
	minutesFor,
	queueEntry,
	shiftDay,
	weekTotal,
	weeklyActivity,
	type ActivityEntry
} from './activity.ts';

const e = (day: string, minutes: number, kind: ActivityEntry['kind'] = 'marche') => ({
	day,
	kind,
	minutes
});

describe('jours du calendrier', () => {
	it('décale d’un jour, même au changement d’heure ou d’année', () => {
		expect(shiftDay('2026-03-29', 1)).toBe('2026-03-30'); // passage à l'heure d'été
		expect(shiftDay('2026-10-25', 1)).toBe('2026-10-26'); // passage à l'heure d'hiver
		expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
		expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
	});
});

describe('saisie en un geste', () => {
	it('+10 / −10 bornés, 0 efface', () => {
		expect(applyDelta(20, 10)).toBe(30);
		expect(applyDelta(5, -10)).toBe(0);
		expect(applyDelta(595, 30)).toBe(600);
	});

	it('valeur notée pour un jour et une activité', () => {
		const list = [e('2026-12-17', 20), e('2026-12-17', 15, 'velo')];
		expect(minutesFor(list, '2026-12-17', 'velo')).toBe(15);
		expect(minutesFor(list, '2026-12-16', 'marche')).toBe(0);
	});
});

describe('hors ligne : saisies en attente', () => {
	it('la dernière saisie gagne, une seule par jour et activité', () => {
		let pending: ActivityEntry[] = [];
		pending = queueEntry(pending, e('2026-12-17', 10));
		pending = queueEntry(pending, e('2026-12-17', 20));
		pending = queueEntry(pending, e('2026-12-17', 5, 'velo'));
		expect(pending).toEqual([e('2026-12-17', 20), e('2026-12-17', 5, 'velo')]);
	});

	it('le carnet affiché combine serveur et attente ; 0 efface', () => {
		const server = [e('2026-12-16', 30), e('2026-12-17', 10)];
		const pending = [e('2026-12-17', 25), e('2026-12-16', 0)];
		expect(mergeEntries(server, pending)).toEqual([e('2026-12-17', 25)]);
	});
});

describe('totaux et objectif du kiné', () => {
	const now = new Date(2026, 11, 17, 20); // jeudi 17 décembre
	const entries = [
		e('2026-12-13', 60), // dimanche d'avant
		e('2026-12-14', 30),
		e('2026-12-15', 20, 'velo'),
		e('2026-12-17', 25),
		e('2026-12-20', 10) // dimanche
	];

	it('semaine du lundi au dimanche', () => {
		expect(weekTotal(entries, now)).toBe(85);
	});

	it('affiché sans jugement', () => {
		expect(goalText(85, 150)).toBe('85 min sur 150');
		expect(goalText(200, 150)).toBe('200 min sur 150');
		expect(goalText(85, 0)).toBe('85 min');
		expect(formatMinutes(45)).toBe('45 min');
		expect(formatMinutes(60)).toBe('1 h');
		expect(formatMinutes(95)).toBe('1 h 35');
	});

	it('semaines pour le kiné, sans remonter avant le début du programme', () => {
		const weeks = weeklyActivity(entries, now, 8, '2026-12-09');
		expect(weeks.map((w) => [w.label, w.minutes, w.activeDays])).toEqual([
			['sem. du 07/12', 60, 1],
			['sem. du 14/12', 85, 4]
		]);
		expect(weeklyActivity([], now, 3)).toHaveLength(3);
	});
});
