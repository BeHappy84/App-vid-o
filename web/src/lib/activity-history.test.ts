process.env.TZ = 'Europe/Paris';

import { describe, expect, it } from 'vitest';
import type { ActivityEntry } from './activity.ts';
import {
	activityHistory,
	availablePeriods,
	axisLabel,
	formatDiff,
	historyFigures,
	historySummary,
	kindBreakdown
} from './activity-history.ts';

const e = (day: string, minutes: number, kind: ActivityEntry['kind'] = 'marche') => ({
	day,
	kind,
	minutes
});

// Mercredi 23/12/2026, 10 h (heure de Paris).
const now = new Date(2026, 11, 23, 10);

const entries = [
	e('2026-12-07', 20),
	e('2026-12-09', 30),
	e('2026-12-09', 15, 'velo'),
	e('2026-12-14', 30),
	e('2026-12-15', 25),
	e('2026-12-20', 40, 'autre'),
	e('2026-12-21', 20),
	e('2026-12-22', 10, 'velo')
];

describe('activityHistory', () => {
	it('range les minutes par semaine, par activité et par jour', () => {
		const weeks = activityHistory({ entries, now, weeks: 3 });
		expect(weeks.map((w) => w.monday)).toEqual(['2026-12-07', '2026-12-14', '2026-12-21']);
		const [w1, w2, w3] = weeks;
		expect(w1.label).toBe('07/12 – 13/12');
		expect(w1.minutes).toBe(65);
		expect(w1.byKind).toEqual({ marche: 50, velo: 15, autre: 0 });
		expect(w1.days).toEqual([20, 0, 45, 0, 0, 0, 0]);
		expect(w1.activeDays).toBe(2);
		expect(w1.diff).toBeNull();
		expect(w2.minutes).toBe(95);
		expect(w2.days).toEqual([30, 25, 0, 0, 0, 0, 40]);
		expect(w2.diff).toBe(30);
		expect(w3.current).toBe(true);
		expect(w3.minutes).toBe(30);
		expect(w3.diff).toBe(-65);
		expect(weeks.filter((w) => w.current)).toHaveLength(1);
	});

	it('ne remonte pas avant le début du programme', () => {
		const weeks = activityHistory({ entries, now, weeks: 12, firstDay: '2026-12-16' });
		expect(weeks.map((w) => w.monday)).toEqual(['2026-12-14', '2026-12-21']);
	});

	it('compte les séances de la semaine (jour de Paris) et leur durée notée', () => {
		const weeks = activityHistory({
			entries,
			now,
			weeks: 2,
			sessions: [
				// Dimanche 20/12 à 23 h 30 à Paris = 22 h 30 UTC : semaine du 14.
				{ performed_at: '2026-12-20 22:30:00.000Z', duration_minutes: 25 },
				{ performed_at: '2026-12-15 08:00:00.000Z', duration_minutes: 0 },
				// Lundi 21/12 à 0 h 30 à Paris : semaine en cours.
				{ performed_at: '2026-12-20 23:30:00.000Z', duration_minutes: 30 }
			]
		});
		expect(weeks[0]).toMatchObject({ sessions: 2, sessionMinutes: 25 });
		expect(weeks[1]).toMatchObject({ sessions: 1, sessionMinutes: 30 });
	});

	it('marque les semaines qui touchent une pause du kiné', () => {
		const weeks = activityHistory({
			entries,
			now,
			weeks: 3,
			pause: { start: '2026-12-13', end: '2026-12-15' }
		});
		expect(weeks.map((w) => w.paused)).toEqual([true, true, false]);
		const none = activityHistory({ entries, now, weeks: 3, pause: { start: '', end: '' } });
		expect(none.some((w) => w.paused)).toBe(false);
	});
});

describe('chiffres et textes', () => {
	const weeks = activityHistory({ entries, now, weeks: 3 });

	it('semaine en cours à part, moyenne des semaines finies seulement', () => {
		const f = historyFigures(weeks);
		expect(f.current?.monday).toBe('2026-12-21');
		expect(f.previous?.monday).toBe('2026-12-14');
		expect(f.average).toBe(80); // (65 + 95) / 2
		expect(f.averageWeeks).toBe(2);
		expect(historyFigures([]).average).toBeNull();
	});

	it('écarts : une soustraction signée, sans jugement', () => {
		expect(formatDiff(30)).toBe('+30 min');
		expect(formatDiff(-65)).toBe('−65 min');
		expect(formatDiff(0)).toBe('=');
		expect(formatDiff(null)).toBe('—');
		expect(kindBreakdown({ marche: 50, velo: 15, autre: 0 })).toBe('marche 50, vélo 15');
		expect(kindBreakdown({ marche: 0, velo: 0, autre: 0 })).toBe('rien de noté');
		expect(axisLabel(weeks[2])).toBe('21/12 (en cours)');
	});

	it('résumé factuel : seul repère = l’objectif du kiné, aucun mot de jugement', () => {
		const withGoal = historySummary(weeks, 150);
		expect(withGoal).toContain('Semaine en cours (21/12 – 27/12) : 30 min (marche 20, vélo 10)');
		expect(withGoal).toContain('objectif fixé : 150 min par semaine');
		const noGoal = historySummary(weeks, 0);
		expect(noGoal).toContain('pas d’objectif fixé');
		for (const text of [withGoal, noGoal]) {
			expect(text).not.toMatch(/bien|insuffisant|bravo|retard|norme|recommand|attention/i);
		}
	});
});

describe('availablePeriods', () => {
	it('ne propose une durée plus longue que s’il y a plus de semaines à montrer', () => {
		expect(availablePeriods(3)).toEqual([8]);
		expect(availablePeriods(8)).toEqual([8]);
		expect(availablePeriods(9)).toEqual([8, 12]);
		expect(availablePeriods(26)).toEqual([8, 12, 26]);
	});
});
