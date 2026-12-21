/**
 * Historique de l'activité au quotidien pour le kiné (D14, suite de B6) — logique pure, testée
 * (activity-history.test.ts).
 *
 * But : suivre le réentraînement à l'effort semaine après semaine, d'un coup d'œil. L'app
 * additionne et range ce que le patient a noté ; elle n'interprète rien : pas de norme, pas de
 * « bien » ou « insuffisant », pas d'objectif inventé. Le seul repère est l'objectif hebdomadaire
 * fixé par le kiné dans le programme (0 = aucun). Les écarts d'une semaine à l'autre sont des
 * soustractions, affichées avec leur signe, sans couleur.
 */
import { ACTIVITY_KINDS, shiftDay, type ActivityEntry, type ActivityKind } from './activity.ts';
import { parsePbDate } from './dates.ts';
import { localDay, startOfWeek } from './session-flow.ts';
import type { PbDate } from './types.ts';

/** Durées proposées au kiné pour l'historique (en semaines). */
export const HISTORY_PERIODS = [8, 12, 26] as const;
export type HistoryPeriod = (typeof HISTORY_PERIODS)[number];

/**
 * Durées à proposer selon le nombre de semaines disponibles (depuis le début du programme) :
 * inutile d'offrir « 26 semaines » à un programme commencé il y a 3 semaines.
 */
export function availablePeriods(weekCount: number): HistoryPeriod[] {
	return HISTORY_PERIODS.filter((p, i) => i === 0 || weekCount > HISTORY_PERIODS[i - 1]);
}

export const WEEKDAY_SHORT = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'] as const;

/** Séance du programme, réduite à ce qui compte ici. */
export interface HistorySession {
	performed_at: PbDate;
	duration_minutes?: number;
}

export interface HistoryWeek {
	/** Lundi « AAAA-MM-JJ ». */
	monday: string;
	/** « 14/12 – 20/12 ». */
	label: string;
	/** Semaine en cours (pas finie : ne se compare pas aux autres). */
	current: boolean;
	minutes: number;
	byKind: Record<ActivityKind, number>;
	/** Minutes notées chaque jour, du lundi au dimanche. */
	days: number[];
	activeDays: number;
	/** Séances faites cette semaine (tous programmes) et leur durée notée (0 = non notée). */
	sessions: number;
	sessionMinutes: number;
	/** Minutes de cette semaine moins celles de la semaine d'avant (null pour la première). */
	diff: number | null;
	/** Semaine qui touche une pause décidée par le kiné. */
	paused: boolean;
}

export interface HistoryInput {
	entries: readonly ActivityEntry[];
	sessions?: readonly HistorySession[];
	now: Date;
	weeks: number;
	/** Début du programme (« AAAA-MM-JJ ») : aucune semaine vide avant. */
	firstDay?: string | null;
	/** Pause du programme, jours « AAAA-MM-JJ » inclus (vides = pas de pause). */
	pause?: { start: string; end: string } | null;
}

function ddmm(day: string): string {
	const [, m, d] = day.split('-');
	return `${d}/${m}`;
}

function dayToDate(day: string): Date {
	const [y, m, d] = day.split('-').map(Number);
	return new Date(y, m - 1, d);
}

/** Semaines de la plus ancienne à la plus récente (semaine en cours comprise). */
export function activityHistory(input: HistoryInput): HistoryWeek[] {
	const { entries, sessions = [], now, weeks, firstDay = null, pause = null } = input;
	const currentMonday = localDay(startOfWeek(now));
	const firstMonday = firstDay ? localDay(startOfWeek(dayToDate(firstDay))) : null;
	const sessionDays = sessions
		.map((s) => {
			const date = parsePbDate(s.performed_at);
			return date ? { day: localDay(date), minutes: s.duration_minutes ?? 0 } : null;
		})
		.filter((s) => s !== null);

	const result: HistoryWeek[] = [];
	for (let k = weeks - 1; k >= 0; k--) {
		const monday = shiftDay(currentMonday, -7 * k);
		if (firstMonday && monday < firstMonday) continue;
		const sunday = shiftDay(monday, 6);
		const inWeek = entries.filter((e) => e.day >= monday && e.day <= sunday && e.minutes > 0);
		const byKind = Object.fromEntries(ACTIVITY_KINDS.map((kind) => [kind, 0])) as Record<
			ActivityKind,
			number
		>;
		const days = [0, 0, 0, 0, 0, 0, 0];
		for (const e of inWeek) {
			byKind[e.kind] += e.minutes;
			days[dayIndex(monday, e.day)] += e.minutes;
		}
		const weekSessions = sessionDays.filter((s) => s.day >= monday && s.day <= sunday);
		const minutes = inWeek.reduce((sum, e) => sum + e.minutes, 0);
		const previous = result.at(-1);
		result.push({
			monday,
			label: `${ddmm(monday)} – ${ddmm(sunday)}`,
			current: k === 0,
			minutes,
			byKind,
			days,
			activeDays: days.filter((m) => m > 0).length,
			sessions: weekSessions.length,
			sessionMinutes: weekSessions.reduce((sum, s) => sum + s.minutes, 0),
			diff: previous ? minutes - previous.minutes : null,
			paused: Boolean(pause?.start && pause.end && pause.start <= sunday && pause.end >= monday)
		});
	}
	return result;
}

/** Rang du jour dans sa semaine (0 = lundi), par différence de dates du calendrier. */
function dayIndex(monday: string, day: string): number {
	for (let i = 0; i < 7; i++) if (shiftDay(monday, i) === day) return i;
	return 0;
}

export interface HistoryFigures {
	current: HistoryWeek | null;
	previous: HistoryWeek | null;
	/** Moyenne des semaines complètes (jusqu'à 4, les plus récentes), arrondie à la minute. */
	average: number | null;
	averageWeeks: number;
}

/** Chiffres clés : semaine en cours, semaine précédente, moyenne des dernières semaines finies. */
export function historyFigures(weeks: readonly HistoryWeek[]): HistoryFigures {
	const current = weeks.find((w) => w.current) ?? null;
	const complete = weeks.filter((w) => !w.current);
	const lastFour = complete.slice(-4);
	return {
		current,
		previous: complete.at(-1) ?? null,
		average:
			lastFour.length > 0
				? Math.round(lastFour.reduce((sum, w) => sum + w.minutes, 0) / lastFour.length)
				: null,
		averageWeeks: lastFour.length
	};
}

/** « +20 min », « −15 min », « = » : une soustraction, jamais un jugement. */
export function formatDiff(diff: number | null): string {
	if (diff === null) return '—';
	if (diff === 0) return '=';
	return `${diff > 0 ? '+' : '−'}${Math.abs(diff)} min`;
}

/** Répartition « marche 30, vélo 15 » (activités notées seulement). */
export function kindBreakdown(byKind: Record<ActivityKind, number>): string {
	const parts = ACTIVITY_KINDS.filter((k) => byKind[k] > 0).map(
		(k) => `${KIND_WORDS[k]} ${byKind[k]}`
	);
	return parts.length > 0 ? parts.join(', ') : 'rien de noté';
}

const KIND_WORDS: Record<ActivityKind, string> = {
	marche: 'marche',
	velo: 'vélo',
	autre: 'autre'
};

/** Résumé du graphique, lu par les lecteurs d'écran (règle : graphique = résumé + tableau). */
export function historySummary(weeks: readonly HistoryWeek[], goal: number): string {
	if (weeks.length === 0) return 'Aucune semaine à afficher.';
	const f = historyFigures(weeks);
	const parts: string[] = [];
	if (f.current) {
		parts.push(
			`Semaine en cours (${f.current.label}) : ${f.current.minutes} min (${kindBreakdown(f.current.byKind)}) sur ${f.current.activeDays} jour(s)`
		);
	}
	if (f.previous) parts.push(`semaine précédente : ${f.previous.minutes} min`);
	if (f.average !== null) {
		parts.push(
			`moyenne des ${f.averageWeeks} dernière(s) semaine(s) complète(s) : ${f.average} min`
		);
	}
	parts.push(goal > 0 ? `objectif fixé : ${goal} min par semaine` : 'pas d’objectif fixé');
	return parts.join(' ; ') + '.';
}

/** Libellé court d'une semaine pour l'axe du graphique (« 14/12 », « en cours »). */
export function axisLabel(week: HistoryWeek): string {
	return week.current ? `${ddmm(week.monday)} (en cours)` : ddmm(week.monday);
}
