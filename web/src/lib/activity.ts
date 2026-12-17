/**
 * Activité au quotidien (tâche B6) — logique pure, testée (activity.test.ts).
 *
 * Le patient note ses minutes de marche (ou de vélo, ou d'une autre activité) jour par jour ;
 * l'objectif hebdomadaire est fixé par le kiné (0 = pas d'objectif). L'app additionne et
 * affiche, sans jugement : « 75 min sur 150 ». Elle n'alerte jamais sur l'activité.
 *
 * Inspiration : OMS 2020 (lignes directrices sur l'activité physique : 150 à 300 min
 * d'activité modérée par semaine pour l'adulte) ; réadaptation respiratoire (BPCO) où la
 * marche quotidienne est au cœur du programme (HAS, référentiel BPCO 2018). Le chiffre de
 * l'objectif reste le choix du kiné : l'app n'en propose aucun.
 */
import { localDay, startOfWeek } from './session-flow.ts';

export const ACTIVITY_KINDS = ['marche', 'velo', 'autre'] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

export const ACTIVITY_LABELS: Record<ActivityKind, string> = {
	marche: 'Marche',
	velo: 'Vélo',
	autre: 'Autre activité'
};

export const ACTIVITY_ICONS: Record<ActivityKind, string> = {
	marche: '🚶',
	velo: '🚲',
	autre: '🤸'
};

export const MINUTES_MAX = 600;

/** Une ligne du carnet (enregistrement `daily_activities` ou saisie en attente). */
export interface ActivityEntry {
	day: string;
	kind: ActivityKind;
	minutes: number;
}

/** Jour « AAAA-MM-JJ » décalé de `delta` jours (calendrier local, sûr aux changements d'heure). */
export function shiftDay(day: string, delta: number): string {
	const [y, m, d] = day.split('-').map(Number);
	return localDay(new Date(y, m - 1, d + delta));
}

/** Nouvelle valeur après un bouton « +10 » / « −10 » (bornée à 0 … 600 ; 0 = effacer). */
export function applyDelta(current: number, delta: number): number {
	return Math.min(MINUTES_MAX, Math.max(0, current + delta));
}

/** Minutes déjà notées pour un jour et une activité. */
export function minutesFor(entries: readonly ActivityEntry[], day: string, kind: ActivityKind) {
	return entries.find((e) => e.day === day && e.kind === kind)?.minutes ?? 0;
}

/**
 * Carnet affiché = lignes du serveur, remplacées par les saisies encore en attente (hors ligne,
 * la dernière saisie gagne). Une saisie à 0 efface la ligne.
 */
export function mergeEntries(
	server: readonly ActivityEntry[],
	pending: readonly ActivityEntry[]
): ActivityEntry[] {
	const map = new Map<string, ActivityEntry>();
	for (const e of server) map.set(`${e.day}|${e.kind}`, e);
	for (const e of pending) map.set(`${e.day}|${e.kind}`, e);
	return [...map.values()].filter((e) => e.minutes > 0);
}

/** Saisies en attente : une seule par jour et par activité (la dernière). */
export function queueEntry(pending: readonly ActivityEntry[], entry: ActivityEntry) {
	return [...pending.filter((e) => !(e.day === entry.day && e.kind === entry.kind)), entry];
}

/** Total de minutes entre deux jours inclus (« AAAA-MM-JJ » se compare comme du texte). */
function totalBetween(entries: readonly ActivityEntry[], from: string, to: string): number {
	return entries.filter((e) => e.day >= from && e.day <= to).reduce((sum, e) => sum + e.minutes, 0);
}

/** Minutes de la semaine en cours (lundi → dimanche, heure locale). */
export function weekTotal(entries: readonly ActivityEntry[], now: Date): number {
	const monday = localDay(startOfWeek(now));
	return totalBetween(entries, monday, shiftDay(monday, 6));
}

/** « 75 min sur 150 » si le kiné a fixé un objectif, sinon « 75 min ». Jamais de jugement. */
export function goalText(total: number, goal: number): string {
	return goal > 0 ? `${total} min sur ${goal}` : `${total} min`;
}

/** « 1 h 15 » au-delà de 59 min (plus lisible pour un total de semaine). */
export function formatMinutes(minutes: number): string {
	if (minutes < 60) return `${minutes} min`;
	const h = Math.floor(minutes / 60);
	const m = minutes % 60;
	return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
}

export interface ActivityWeek {
	/** Lundi « AAAA-MM-JJ ». */
	monday: string;
	label: string;
	minutes: number;
	/** Jours de la semaine avec au moins une activité notée. */
	activeDays: number;
}

/**
 * Totaux des `weeks` dernières semaines (pour le kiné), sans remonter avant `firstDay` (début du
 * programme) s'il est donné.
 */
export function weeklyActivity(
	entries: readonly ActivityEntry[],
	now: Date,
	weeks = 8,
	firstDay: string | null = null
): ActivityWeek[] {
	const currentMonday = localDay(startOfWeek(now));
	const firstMonday = firstDay ? localDay(startOfWeek(dayToDate(firstDay))) : null;
	const result: ActivityWeek[] = [];
	for (let k = weeks - 1; k >= 0; k--) {
		const monday = shiftDay(currentMonday, -7 * k);
		if (firstMonday && monday < firstMonday) continue;
		const sunday = shiftDay(monday, 6);
		const inWeek = entries.filter((e) => e.day >= monday && e.day <= sunday);
		const [, mm, dd] = monday.split('-');
		result.push({
			monday,
			label: `sem. du ${dd}/${mm}`,
			minutes: inWeek.reduce((sum, e) => sum + e.minutes, 0),
			activeDays: new Set(inWeek.map((e) => e.day)).size
		});
	}
	return result;
}

function dayToDate(day: string): Date {
	const [y, m, d] = day.split('-').map(Number);
	return new Date(y, m - 1, d);
}
