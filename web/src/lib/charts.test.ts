import { describe, expect, it } from 'vitest';
import {
	CHART_COLORS,
	CHART_COLORS_DARK,
	recolorChart,
	activityChartConfig,
	effortChartConfig,
	heartRateChartConfig,
	breathingChartConfig,
	painChartConfig,
	painSeries,
	weeklyChartConfig,
	weeklyCounts,
	weeklyLoadChartConfig
} from './charts.ts';
import type { EffortPoint, WeekLoad } from './effort.ts';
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

describe('effort ressenti et charge', () => {
	const points = [
		{ label: '01/12', effort: 4, duration: 20, load: 80 },
		{ label: '03/12', effort: null, duration: null, load: null }
	] as EffortPoint[];

	it('seuil affiché seulement si le kiné en a fixé un ; trou si effort non renseigné', () => {
		const without = effortChartConfig(points, 0);
		expect(without.data.datasets).toHaveLength(1);
		expect(without.data.datasets[0].data).toEqual([4, null]);
		const withThreshold = effortChartConfig(points, 7);
		expect(withThreshold.data.datasets).toHaveLength(2);
		expect(withThreshold.data.datasets[1].label).toBe('Seuil fixé (7/10)');
	});

	it('charge hebdomadaire en barres', () => {
		const weeks = [{ label: 'sem. du 30/11', load: 80 }] as WeekLoad[];
		expect(weeklyLoadChartConfig(weeks).data.datasets[0].data).toEqual([80]);
	});
});

describe('activité au quotidien', () => {
	it('objectif en pointillé seulement s’il est fixé', () => {
		const weeks = [{ label: 'sem. du 14/12', minutes: 85 }];
		expect(activityChartConfig(weeks, 0).data.datasets).toHaveLength(1);
		const withGoal = activityChartConfig(weeks, 150);
		expect(withGoal.data.datasets[1].label).toBe('Objectif (150 min / semaine)');
		expect(withGoal.data.datasets[0].data).toEqual([85]);
	});
});

describe('graphique des mesures de suivi (A8)', () => {
	it('axe du temps proportionnel, en jours, sans effet de fuseau', async () => {
		const { dayNumber, dayNumberLabel } = await import('./charts.ts');
		expect(dayNumber('2026-12-10') - dayNumber('2026-11-20')).toBe(20);
		// Passage à l'heure d'hiver (25/10/2026) : toujours 1 jour d'écart.
		expect(dayNumber('2026-10-26') - dayNumber('2026-10-25')).toBe(1);
		expect(dayNumberLabel(dayNumber('2026-03-05'))).toBe('05/03');
	});

	it('une courbe, points placés à leur date, axe vertical à partir de 0, sans légende', async () => {
		const { assessmentChartConfig, dayNumber } = await import('./charts.ts');
		const cfg = assessmentChartConfig(
			[
				{ day: '2026-11-20', value: 9 },
				{ day: '2026-12-10', value: 12 }
			],
			'Lever de chaise en 30 s',
			'levers'
		);
		expect(cfg.data.datasets).toHaveLength(1);
		expect(cfg.data.datasets[0].data).toEqual([
			{ x: dayNumber('2026-11-20'), y: 9 },
			{ x: dayNumber('2026-12-10'), y: 12 }
		]);
		const scales = cfg.options?.scales as Record<string, Record<string, unknown>>;
		expect(scales.x.min).toBe(dayNumber('2026-11-20') - 2);
		expect(scales.y.beginAtZero).toBe(true);
	});
});

describe('graphiques en mode sombre (B1b)', () => {
	it('remplace chaque couleur de la charte par son équivalente, sans toucher aux données', () => {
		const tooltip = () => 'x';
		const config = {
			type: 'line',
			data: {
				labels: ['#154e63 n’est pas une couleur ici ?', 'sem. 1'],
				datasets: [{ data: [1, 2], borderColor: CHART_COLORS.after, pointStyle: 'rect' }]
			},
			options: { plugins: { tooltip: { callbacks: { label: tooltip } } } },
			extra: [CHART_COLORS.threshold, '#123456']
		};
		const dark = recolorChart(config, true);
		expect(dark.data.datasets[0].borderColor).toBe(CHART_COLORS_DARK.after);
		expect(dark.data.datasets[0].data).toEqual([1, 2]);
		expect(dark.data.labels).toEqual(config.data.labels);
		expect(dark.extra).toEqual([CHART_COLORS_DARK.threshold, '#123456']);
		expect(dark.options.plugins.tooltip.callbacks.label).toBe(tooltip);
		expect(config.data.datasets[0].borderColor).toBe(CHART_COLORS.after); // original intact
	});

	it('en clair : la configuration est rendue telle quelle', () => {
		const config = { a: CHART_COLORS.bars };
		expect(recolorChart(config, false)).toBe(config);
	});

	it('chaque rôle a une couleur sombre différente de la claire', () => {
		for (const key of Object.keys(CHART_COLORS) as (keyof typeof CHART_COLORS)[]) {
			expect(CHART_COLORS_DARK[key]).not.toBe(CHART_COLORS[key]);
		}
	});
});

describe('fréquence cardiaque de fin (B11)', () => {
	const points = [
		{ date: new Date(2026, 11, 10), label: '10/12', heartRate: 112, effort: 4 },
		{ date: new Date(2026, 11, 12), label: '12/12', heartRate: 126, effort: null }
	];

	it('sans réglage du kiné : la courbe seule, aucune zone inventée', () => {
		const config = heartRateChartConfig(points, {
			hr_target_min: 0,
			hr_target_max: 0,
			hr_alert: 0
		});
		expect(config.data.datasets).toHaveLength(1);
		expect(config.data.datasets[0].data).toEqual([112, 126]);
	});

	it('fourchette et seuil du kiné en pointillés, échelle autour des valeurs', () => {
		const config = heartRateChartConfig(points, {
			hr_target_min: 100,
			hr_target_max: 120,
			hr_alert: 130
		});
		expect(config.data.datasets.map((d) => d.label)).toEqual([
			'FC de fin de séance (/min)',
			'Fourchette visée : bas (100)',
			'Fourchette visée : haut (120)',
			"Seuil d'alerte (130)"
		]);
		const y = (config.options?.scales as { y: { suggestedMin: number; suggestedMax: number } }).y;
		expect([y.suggestedMin, y.suggestedMax]).toEqual([90, 140]);
	});
});

describe('essoufflement et saturation (B12)', () => {
	const points = [
		{ date: new Date(2026, 11, 9), label: '09/12', dyspnea: null, spo2: 91 },
		{ date: new Date(2026, 11, 10), label: '10/12', dyspnea: 3, spo2: 95 },
		{ date: new Date(2026, 11, 12), label: '12/12', dyspnea: 5, spo2: null }
	];

	it('essoufflement sur 10, trous reliés sans valeur inventée, seuil nommé', () => {
		const c = breathingChartConfig(points, 'dyspnea', 6);
		const [line, threshold] = c.data.datasets;
		expect(line.data).toEqual([null, 3, 5]);
		expect((line as { spanGaps?: boolean }).spanGaps).toBe(true);
		expect(threshold.label).toBe("Seuil d'alerte (6/10 ou plus)");
		expect(c.options?.scales?.y).toMatchObject({ min: 0, max: 10 });
	});

	it('saturation : échelle serrée sous 100 %, pas de seuil s’il vaut 0', () => {
		const c = breathingChartConfig(points, 'spo2', 0);
		expect(c.data.datasets).toHaveLength(1);
		expect(c.data.datasets[0].data).toEqual([91, 95, null]);
		expect(c.options?.scales?.y).toMatchObject({ suggestedMin: 88, max: 100 });
		expect(breathingChartConfig(points, 'spo2', 90).data.datasets[1].label).toBe(
			"Seuil d'alerte (90 % ou moins)"
		);
	});
});
