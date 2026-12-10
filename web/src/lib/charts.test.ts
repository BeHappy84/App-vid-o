import { describe, expect, it } from 'vitest';
import { painChartConfig, painSeries, weeklyChartConfig, weeklyCounts } from './charts.ts';
import type { Session } from './types.ts';

const session = (iso: string, before: number, after: number) =>
	({ performed_at: iso, pain_before: before, pain_after: after }) as Session;

describe('painSeries', () => {
	it('trie de la plus ancienne à la plus récente et ignore les dates vides', () => {
		const pts = painSeries([
			session('2026-12-09 10:00:00.000Z', 4, 6),
			session('', 1, 1),
			session('2026-12-01 10:00:00.000Z', 3, 2)
		]);
		expect(pts.map((p) => [p.before, p.after])).toEqual([
			[3, 2],
			[4, 6]
		]);
	});

	it('garde les N dernières séances', () => {
		const many = Array.from({ length: 40 }, (_, i) =>
			session(`2026-10-${String((i % 28) + 1).padStart(2, '0')} 0${i % 10}:00:00.000Z`, 1, i % 10)
		);
		expect(painSeries(many, 30)).toHaveLength(30);
	});
});

describe('weeklyCounts', () => {
	const now = new Date(2026, 11, 10, 12); // jeudi 10 décembre
	it('compte les séances par semaine (lundi → dimanche)', () => {
		const dates = [
			new Date(2026, 11, 7, 9), // lundi de la semaine en cours
			new Date(2026, 11, 10, 8),
			new Date(2026, 11, 6, 22) // dimanche précédent
		];
		const weeks = weeklyCounts(dates, null, now, 3);
		expect(weeks.map((w) => w.count)).toEqual([0, 1, 2]);
		expect(weeks[2].start).toEqual(new Date(2026, 11, 7));
	});

	it('ne remonte pas avant le début du programme', () => {
		const weeks = weeklyCounts([], new Date(2026, 11, 2), now, 8);
		expect(weeks).toHaveLength(2);
	});
});

describe('réglages des graphiques', () => {
	it('courbe de douleur : seuil du kiné en ligne et séries distinguées par le trait', () => {
		const cfg = painChartConfig(painSeries([session('2026-12-01 10:00:00.000Z', 3, 2)]), 6);
		const [after, before, threshold] = cfg.data.datasets;
		expect(threshold.data).toEqual([6]);
		expect((before as { borderDash?: number[] }).borderDash).toBeDefined();
		expect((after as { borderDash?: number[] }).borderDash).toBeUndefined();
	});

	it('séances par semaine : objectif du programme', () => {
		const cfg = weeklyChartConfig([{ start: new Date(), label: 'x', count: 2 }], 3);
		expect(cfg.data.datasets[1].data).toEqual([3]);
	});
});
