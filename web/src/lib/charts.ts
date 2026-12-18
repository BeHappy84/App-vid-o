/**
 * Données et réglages des graphiques du suivi (Chart.js). Fonctions pures, testées
 * (charts.test.ts) ; le dessin est fait par le composant ChartCanvas.svelte.
 *
 * Accessibilité : les séries se distinguent par le trait (plein / pointillé) et la forme des
 * points, pas seulement par la couleur ; chaque graphique a aussi un tableau de données.
 */
import type { ChartConfiguration } from 'chart.js';
import { formatShortDate, parsePbDate } from './dates.ts';
import type { BreathingPoint } from './breathing.ts';
import type { EffortPoint, WeekLoad } from './effort.ts';
import type { HeartRatePoint } from './heart-rate.ts';
import { startOfWeek } from './session-flow.ts';
import type { Session } from './types.ts';

export interface PainPoint {
	date: Date;
	label: string;
	before: number;
	after: number;
}

/** Douleur avant/après de chaque séance, de la plus ancienne à la plus récente. */
export function painSeries(sessions: readonly Session[], limit = 30): PainPoint[] {
	return sessions
		.map((s) => ({ s, date: parsePbDate(s.performed_at) }))
		.filter((x): x is { s: Session; date: Date } => x.date !== null)
		.sort((a, b) => a.date.getTime() - b.date.getTime())
		.slice(-limit)
		.map(({ s, date }) => ({
			date,
			label: formatShortDate(date),
			before: s.pain_before,
			after: s.pain_after
		}));
}

export interface WeekCount {
	/** Lundi 00:00 (heure locale). */
	start: Date;
	label: string;
	count: number;
}

/**
 * Séances par semaine (lundi → dimanche), des `weeks` dernières semaines, sans remonter avant
 * la semaine de début du programme.
 */
export function weeklyCounts(
	dates: readonly Date[],
	programStart: Date | null,
	now: Date,
	weeks = 8
): WeekCount[] {
	const current = startOfWeek(now);
	const first = programStart ? startOfWeek(programStart) : null;
	const result: WeekCount[] = [];
	for (let k = weeks - 1; k >= 0; k--) {
		const start = new Date(current.getFullYear(), current.getMonth(), current.getDate() - 7 * k);
		if (first && start.getTime() < first.getTime()) continue;
		const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
		const count = dates.filter(
			(d) => d.getTime() >= start.getTime() && d.getTime() < end.getTime()
		).length;
		result.push({ start, label: `sem. du ${formatShortDate(start)}`, count });
	}
	return result;
}

/**
 * Couleurs des graphiques sur fond clair (contraste ≥ 3:1 sur blanc, testé). Charte « Club »
 * (fusion du 18/12/2026) : orange brûlé de la version papier de la charte pour les courbes
 * principales, mêmes rôles que le thème sombre.
 */
export const CHART_COLORS = {
	after: '#8a3b00',
	before: '#6b7682',
	threshold: '#b3261e',
	bars: '#a04500',
	target: '#9a5b00',
	effort: '#5b3a8a'
} as const;

/** Mêmes rôles en mode sombre (B1b) : éclaircies pour rester lisibles sur fond foncé (testé). */
export const CHART_COLORS_DARK: Record<keyof typeof CHART_COLORS, string> = {
	after: '#ff7f27',
	before: '#a3adb7',
	threshold: '#ff8c87',
	bars: '#ff9447',
	target: '#f2c14e',
	effort: '#c3a6ee'
};

/** Texte des axes et quadrillage, selon le thème (Chart.js : `defaults.color` / `borderColor`). */
export const CHART_CHROME = {
	light: { text: '#4a525c', grid: 'rgba(0, 0, 0, 0.1)' },
	dark: { text: '#b9bcc2', grid: 'rgba(255, 255, 255, 0.16)' }
} as const;

const COLORS = CHART_COLORS;

/**
 * Configuration repeinte pour le mode sombre : chaque couleur claire de la charte est remplacée
 * par son équivalente sombre, partout dans l'objet (jeux de données, annotations…). Les
 * données ne sont jamais touchées (seules les chaînes égales à une couleur de la charte).
 */
export function recolorChart<T>(config: T, dark: boolean): T {
	if (!dark) return config;
	const map = new Map<string, string>(
		(Object.keys(CHART_COLORS) as (keyof typeof CHART_COLORS)[]).map((k) => [
			CHART_COLORS[k],
			CHART_COLORS_DARK[k]
		])
	);
	const walk = (value: unknown): unknown => {
		if (typeof value === 'string') return map.get(value) ?? value;
		if (Array.isArray(value)) return value.map(walk);
		if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
			return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, walk(v)]));
		}
		return value; // fonctions (infobulles), dates… : inchangées
	};
	return walk(config) as T;
}

const BASE_OPTIONS = {
	responsive: true,
	maintainAspectRatio: false,
	animation: false as const,
	// Net à l'écran comme à l'impression.
	devicePixelRatio: 2
};

export function painChartConfig(
	points: readonly PainPoint[],
	threshold: number
): ChartConfiguration {
	return {
		type: 'line',
		data: {
			labels: points.map((p) => p.label),
			datasets: [
				{
					label: 'Douleur après la séance',
					data: points.map((p) => p.after),
					borderColor: COLORS.after,
					backgroundColor: COLORS.after,
					borderWidth: 3,
					pointStyle: 'circle',
					pointRadius: 4
				},
				{
					label: 'Douleur avant la séance',
					data: points.map((p) => p.before),
					borderColor: COLORS.before,
					backgroundColor: COLORS.before,
					borderWidth: 2,
					borderDash: [6, 4],
					pointStyle: 'rect',
					pointRadius: 4
				},
				{
					label: `Seuil fixé (${threshold}/10)`,
					data: points.map(() => threshold),
					borderColor: COLORS.threshold,
					borderWidth: 2,
					borderDash: [2, 3],
					pointRadius: 0
				}
			]
		},
		options: {
			...BASE_OPTIONS,
			scales: {
				y: { min: 0, max: 10, ticks: { stepSize: 2 }, title: { display: true, text: '/10' } }
			},
			plugins: { legend: { labels: { usePointStyle: true } } }
		}
	};
}

export function weeklyChartConfig(weeks: readonly WeekCount[], target: number): ChartConfiguration {
	return {
		type: 'bar',
		data: {
			labels: weeks.map((w) => w.label),
			datasets: [
				{
					type: 'bar',
					label: 'Séances faites',
					data: weeks.map((w) => w.count),
					backgroundColor: COLORS.bars
				},
				{
					type: 'line',
					label: `Objectif (${target} / semaine)`,
					data: weeks.map(() => target),
					borderColor: COLORS.target,
					borderWidth: 2,
					borderDash: [6, 4],
					pointRadius: 0
				}
			]
		},
		options: {
			...BASE_OPTIONS,
			scales: {
				y: {
					beginAtZero: true,
					suggestedMax: Math.max(target, ...weeks.map((w) => w.count)) + 1,
					ticks: { stepSize: 1 }
				}
			}
		}
	};
}

/**
 * Effort ressenti (CR10) par séance. Le seuil n'apparaît que si le kiné en a fixé un. Les
 * séances sans effort renseigné laissent un trou (pas de valeur inventée).
 */
export function effortChartConfig(
	points: readonly EffortPoint[],
	threshold: number
): ChartConfiguration {
	const datasets: ChartConfiguration<'line'>['data']['datasets'] = [
		{
			label: 'Effort ressenti (CR10)',
			data: points.map((p) => p.effort),
			borderColor: COLORS.effort,
			backgroundColor: COLORS.effort,
			borderWidth: 3,
			pointStyle: 'triangle',
			pointRadius: 5,
			spanGaps: false
		}
	];
	if (threshold > 0) {
		datasets.push({
			label: `Seuil fixé (${threshold}/10)`,
			data: points.map(() => threshold),
			borderColor: COLORS.threshold,
			borderWidth: 2,
			borderDash: [2, 3],
			pointRadius: 0
		});
	}
	return {
		type: 'line',
		data: { labels: points.map((p) => p.label), datasets },
		options: {
			...BASE_OPTIONS,
			scales: {
				y: { min: 0, max: 10, ticks: { stepSize: 2 }, title: { display: true, text: '/10' } }
			},
			plugins: { legend: { labels: { usePointStyle: true } } }
		}
	} as ChartConfiguration;
}

/**
 * FC de fin de séance (B11) : la courbe, et en pointillés la fourchette et le seuil fixés par le
 * kiné (s'il les a fixés). Aucune zone calculée par l'app.
 */
export function heartRateChartConfig(
	points: readonly HeartRatePoint[],
	settings: { hr_target_min: number; hr_target_max: number; hr_alert: number }
): ChartConfiguration {
	const datasets: ChartConfiguration<'line'>['data']['datasets'] = [
		{
			label: 'FC de fin de séance (/min)',
			data: points.map((p) => p.heartRate),
			borderColor: COLORS.after,
			backgroundColor: COLORS.after,
			borderWidth: 3,
			pointStyle: 'rectRot',
			pointRadius: 5
		}
	];
	const line = (label: string, value: number, color: string, dash: number[]) =>
		datasets.push({
			label,
			data: points.map(() => value),
			borderColor: color,
			borderWidth: 2,
			borderDash: dash,
			pointRadius: 0
		});
	if (settings.hr_target_min > 0) {
		line(
			`Fourchette visée : bas (${settings.hr_target_min})`,
			settings.hr_target_min,
			COLORS.target,
			[6, 4]
		);
	}
	if (settings.hr_target_max > 0) {
		line(
			`Fourchette visée : haut (${settings.hr_target_max})`,
			settings.hr_target_max,
			COLORS.target,
			[6, 4]
		);
	}
	if (settings.hr_alert > 0) {
		line(`Seuil d'alerte (${settings.hr_alert})`, settings.hr_alert, COLORS.threshold, [2, 3]);
	}
	const values = [
		...points.map((p) => p.heartRate),
		settings.hr_target_min,
		settings.hr_target_max,
		settings.hr_alert
	].filter((v) => v > 0);
	return {
		type: 'line',
		data: { labels: points.map((p) => p.label), datasets },
		options: {
			...BASE_OPTIONS,
			scales: {
				y: {
					// Échelle serrée autour des valeurs (pas de 0 : les écarts resteraient invisibles).
					suggestedMin: Math.max(30, Math.min(...values) - 10),
					suggestedMax: Math.max(...values) + 10,
					title: { display: true, text: '/min' }
				}
			},
			plugins: { legend: { labels: { usePointStyle: true } } }
		}
	} as ChartConfiguration;
}

/**
 * Essoufflement (B12, sur 10) ou saturation (%), avec en pointillés le seuil fixé par le kiné.
 * Les séances sans la mesure laissent un trou relié (`spanGaps`) : on ne devine aucune valeur.
 */
export function breathingChartConfig(
	points: readonly BreathingPoint[],
	kind: 'dyspnea' | 'spo2',
	threshold: number
): ChartConfiguration {
	const dyspnea = kind === 'dyspnea';
	const datasets: ChartConfiguration<'line'>['data']['datasets'] = [
		{
			label: dyspnea ? 'Essoufflement de fin (/10)' : 'Saturation de fin (%)',
			data: points.map((p) => (dyspnea ? p.dyspnea : p.spo2)),
			borderColor: dyspnea ? COLORS.effort : COLORS.after,
			backgroundColor: dyspnea ? COLORS.effort : COLORS.after,
			borderWidth: 3,
			pointStyle: dyspnea ? 'triangle' : 'circle',
			pointRadius: 5,
			spanGaps: true
		}
	];
	if (threshold > 0) {
		datasets.push({
			label: dyspnea
				? `Seuil d'alerte (${threshold}/10 ou plus)`
				: `Seuil d'alerte (${threshold} % ou moins)`,
			data: points.map(() => threshold),
			borderColor: COLORS.threshold,
			borderWidth: 2,
			borderDash: [2, 3],
			pointRadius: 0,
			pointStyle: 'line'
		});
	}
	const values = points
		.map((p) => p.spo2)
		.filter((v): v is number => v !== null)
		.concat(threshold > 0 ? [threshold] : []);
	const y = dyspnea
		? { min: 0, max: 10, ticks: { stepSize: 2 }, title: { display: true, text: '/10' } }
		: {
				// Échelle serrée (pas de 0 : quelques points d'écart doivent se voir).
				suggestedMin: Math.max(70, Math.min(...values) - 3),
				max: 100,
				title: { display: true, text: '%' }
			};
	return {
		type: 'line',
		data: { labels: points.map((p) => p.label), datasets },
		options: {
			...BASE_OPTIONS,
			scales: { y },
			plugins: { legend: { labels: { usePointStyle: true } } }
		}
	} as ChartConfiguration;
}

/** Charge hebdomadaire (somme effort × durée, en UA). */
export function weeklyLoadChartConfig(weeks: readonly WeekLoad[]): ChartConfiguration {
	return {
		type: 'bar',
		data: {
			labels: weeks.map((w) => w.label),
			datasets: [
				{
					label: 'Charge de la semaine (effort × minutes, UA)',
					data: weeks.map((w) => w.load),
					backgroundColor: COLORS.effort
				}
			]
		},
		options: {
			...BASE_OPTIONS,
			scales: { y: { beginAtZero: true, title: { display: true, text: 'UA' } } }
		}
	};
}

/** Minutes d'activité par semaine (carnet du patient), objectif du kiné en pointillé s'il existe. */
export function activityChartConfig(
	weeks: readonly { label: string; minutes: number }[],
	goal: number
): ChartConfiguration {
	const datasets: ChartConfiguration<'bar'>['data']['datasets'] = [
		{
			type: 'bar',
			label: 'Minutes d’activité notées',
			data: weeks.map((w) => w.minutes),
			backgroundColor: COLORS.bars
		}
	];
	if (goal > 0) {
		datasets.push({
			type: 'line',
			label: `Objectif (${goal} min / semaine)`,
			data: weeks.map(() => goal),
			borderColor: COLORS.target,
			borderWidth: 2,
			borderDash: [6, 4],
			pointRadius: 0
		} as unknown as (typeof datasets)[number]);
	}
	return {
		type: 'bar',
		data: { labels: weeks.map((w) => w.label), datasets },
		options: {
			...BASE_OPTIONS,
			scales: { y: { beginAtZero: true, title: { display: true, text: 'min' } } }
		}
	};
}

/** « AAAA-MM-JJ » → numéro de jour (jours depuis 1970, en UTC : pas d'effet de fuseau). */
export function dayNumber(day: string): number {
	const [y, m, d] = day.split('-').map(Number);
	return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** Numéro de jour → « JJ/MM ». */
export function dayNumberLabel(n: number): string {
	const d = new Date(n * 86_400_000);
	return `${String(d.getUTCDate()).padStart(2, '0')}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

/**
 * Mesures d'un test fonctionnel (A8) : une courbe par test, valeurs telles que saisies. Pas de
 * zone « normale » ni de couleur de jugement : le kiné interprète. Axe horizontal proportionnel
 * au temps (deux tests à 3 jours d'écart ne sont pas espacés comme deux tests à 3 semaines) ;
 * axe vertical à partir de 0 pour ne pas grossir visuellement de petits écarts.
 */
export function assessmentChartConfig(
	points: readonly { day: string; value: number }[],
	label: string,
	unit: string
): ChartConfiguration {
	const xs = points.map((p) => dayNumber(p.day));
	// Une seule mesure : on élargit l'axe d'une semaine de part et d'autre.
	const pad = xs.length > 1 ? 2 : 7;
	return {
		type: 'line',
		data: {
			datasets: [
				{
					label,
					data: points.map((p, i) => ({ x: xs[i], y: p.value })),
					borderColor: COLORS.after,
					backgroundColor: COLORS.after,
					borderWidth: 3,
					pointStyle: 'rectRot',
					pointRadius: 6
				}
			]
		},
		options: {
			...BASE_OPTIONS,
			scales: {
				x: {
					type: 'linear',
					min: Math.min(...xs) - pad,
					max: Math.max(...xs) + pad,
					ticks: { callback: (v: number | string) => dayNumberLabel(Number(v)), maxTicksLimit: 6 }
				},
				y: { beginAtZero: true, title: { display: true, text: unit } }
			},
			plugins: {
				legend: { display: false },
				tooltip: {
					callbacks: {
						title: (items: { parsed: { x: number } }[]) => dayNumberLabel(items[0].parsed.x)
					}
				}
			}
		}
	} as unknown as ChartConfiguration;
}
