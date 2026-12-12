/**
 * Données et réglages des graphiques du suivi (Chart.js). Fonctions pures, testées
 * (charts.test.ts) ; le dessin est fait par le composant ChartCanvas.svelte.
 *
 * Accessibilité : les séries se distinguent par le trait (plein / pointillé) et la forme des
 * points, pas seulement par la couleur ; chaque graphique a aussi un tableau de données.
 */
import type { ChartConfiguration } from 'chart.js';
import { formatShortDate, parsePbDate } from './dates.ts';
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
 * Couleurs des graphiques : des NOMS de variables CSS (définies dans app.css), pas des valeurs.
 * Le même graphique est dessiné sur l'écran sombre (charte « Club ») et sur le papier (rapport
 * imprimé, fond blanc) : ChartCanvas lit la valeur `--chart-x` à l'écran et `--chart-x-print`
 * à l'impression, grâce à `resolveThemeColors`.
 */
const COLORS = {
	after: '--chart-after',
	before: '--chart-before',
	threshold: '--chart-threshold',
	bars: '--chart-bars',
	target: '--chart-target'
};

/** Un nom de variable CSS servant de couleur (« --chart-after »). */
const isToken = (value: unknown): value is string =>
	typeof value === 'string' && /^--[a-z0-9-]+$/.test(value);

/**
 * Copie d'une configuration où chaque nom de variable CSS est remplacé par sa valeur, lue par
 * `read` (fonction pure : testée sans navigateur). Les fonctions et objets non simples
 * (dates…) sont gardés tels quels.
 */
export function resolveThemeColors<T>(value: T, read: (token: string) => string): T {
	if (isToken(value)) return read(value) as T;
	if (Array.isArray(value)) return value.map((v) => resolveThemeColors(v, read)) as T;
	if (value && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
		const out: Record<string, unknown> = {};
		for (const [k, v] of Object.entries(value)) out[k] = resolveThemeColors(v, read);
		return out as T;
	}
	return value;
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
