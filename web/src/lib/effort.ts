/**
 * Effort perçu et charge de séance (réentraînement à l'effort, tâche B5) — logique pure, testée.
 *
 * Échelle : CR10 de Borg (0 à 10), dans la version « séance » de Foster (session-RPE) : en fin
 * de séance, le patient dit comment il a trouvé l'effort de la séance DANS L'ENSEMBLE. La
 * « charge de séance » = effort × durée en minutes (unités arbitraires, UA).
 *
 * Sources :
 * - Borg GA. Psychophysical bases of perceived exertion. Med Sci Sports Exerc.
 *   1982;14(5):377-381. doi:10.1249/00005768-198205000-00012
 * - Foster C, Florhaug JA, Franklin J, et al. A new approach to monitoring exercise training.
 *   J Strength Cond Res. 2001;15(1):109-115. (échelle CR10 modifiée, libellés repris ici)
 * - HAS. Consultation et prescription médicale d'activité physique à des fins de santé chez
 *   l'adulte (guide validé le 13/07/2022 ; annexe « Modalités de mesure de l'intensité d'une
 *   activité physique »). https://www.has-sante.fr/jcms/c_2876894/
 * - HAS. Référentiel « Prescription d'activité physique et sportive — BPCO » (2018) : symptômes
 *   (dyspnée) suivis avec une échelle de Borg sur 10.
 *
 * L'app n'interprète pas l'effort : elle l'enregistre, le montre au kiné et n'alerte que si le
 * kiné a fixé un seuil sur le programme (règle 3 du projet).
 */
import { formatShortDate, parsePbDate } from './dates.ts';
import { startOfWeek } from './session-flow.ts';
import type { Session } from './types.ts';

export interface EffortLevel {
	value: number;
	/** Libellé de l'échelle (Foster 2001), vide pour les niveaux intermédiaires. */
	label: string;
	/** Texte complet pour les lecteurs d'écran (« 6 sur 10, entre difficile et très difficile »). */
	spoken: string;
}

const LABELS: Record<number, string> = {
	0: 'Repos',
	1: 'Très, très facile',
	2: 'Facile',
	3: 'Modéré',
	4: 'Un peu difficile',
	5: 'Difficile',
	7: 'Très difficile',
	10: 'Maximal'
};

/**
 * Les 11 niveaux d'une échelle de Borg sur 10, avec leur libellé (ou « entre … et … » pour
 * les niveaux sans libellé). Sert à l'effort (B5) et à l'essoufflement (B12).
 */
export function cr10Levels(labels: Readonly<Record<number, string>>): readonly EffortLevel[] {
	return Array.from({ length: 11 }, (_, value) => {
		const label = labels[value] ?? '';
		if (label) return { value, label, spoken: `${value} sur 10, ${label.toLowerCase()}` };
		const below = [...Array(value).keys()].reverse().find((v) => labels[v]) ?? 0;
		const above = [...Array(11).keys()].find((v) => v > value && labels[v]) ?? 10;
		return {
			value,
			label,
			spoken: `${value} sur 10, entre ${labels[below].toLowerCase()} et ${labels[above].toLowerCase()}`
		};
	});
}

/** Les 11 niveaux de l'échelle d'effort. */
export const EFFORT_LEVELS: readonly EffortLevel[] = cr10Levels(LABELS);

/** Libellé à afficher pour un niveau d'une échelle : le sien, sinon « entre … et … ». */
export function levelLabel(levels: readonly EffortLevel[], value: number): string {
	const level = levels[value];
	if (!level) return '';
	return level.label || level.spoken.replace(/^\d+ sur 10, /, '');
}

/** Libellé à afficher pour un niveau d'effort. */
export function effortLabel(value: number): string {
	return levelLabel(EFFORT_LEVELS, value);
}

/** Valeur du champ `effort_rpe` ("0" … "10", "" = non renseigné) → nombre ou null. */
export function parseEffort(value: string | null | undefined): number | null {
	if (value === null || value === undefined || value === '') return null;
	const n = Number(value);
	return Number.isInteger(n) && n >= 0 && n <= 10 ? n : null;
}

/** Nombre → valeur du champ `effort_rpe`. */
export function effortField(value: number): string {
	if (!Number.isInteger(value) || value < 0 || value > 10) throw new Error('Effort hors échelle');
	return String(value);
}

/** Durées acceptées (minutes) : mêmes bornes que la migration (0 = non renseignée). */
export const DURATION_MIN = 1;
export const DURATION_MAX = 600;

/** Au-delà, la mesure automatique n'est pas proposée (app laissée ouverte, séance reprise…). */
export const MEASURED_DURATION_MAX = 180;

/**
 * Durée mesurée entre le début de la séance et maintenant, en minutes arrondies (au moins 1).
 * `null` si la mesure n'est pas plausible : le patient choisit alors lui-même.
 */
export function measuredDuration(startedAt: string | null | undefined, now: Date): number | null {
	if (!startedAt) return null;
	const start = new Date(startedAt).getTime();
	if (!Number.isFinite(start)) return null;
	const minutes = Math.round((now.getTime() - start) / 60_000);
	if (minutes < 0 || minutes > MEASURED_DURATION_MAX) return null;
	return Math.max(DURATION_MIN, minutes);
}

/** Ajuste une durée avec les boutons − / + (pas de 5 min, bornes respectées). */
export function stepDuration(current: number | null, delta: number): number {
	const base = current ?? 30;
	// Pas « ronds » : 23 + 5 → 25, 23 − 5 → 20.
	const next = delta > 0 ? Math.floor(base / 5) * 5 + delta : Math.ceil(base / 5) * 5 + delta;
	return Math.min(DURATION_MAX, Math.max(DURATION_MIN, next));
}

export function isValidDuration(value: number | null): value is number {
	return (
		value !== null && Number.isInteger(value) && value >= DURATION_MIN && value <= DURATION_MAX
	);
}

/** Charge de séance (Foster 2001) = effort × durée ; null si l'un des deux manque. */
export function sessionLoad(effort: number | null, durationMinutes: number): number | null {
	if (effort === null || !isValidDuration(durationMinutes)) return null;
	return effort * durationMinutes;
}

/**
 * Effort au seuil fixé par le kiné ou au-dessus (règle « ≥ », comme la douleur).
 * Seuil 0 = le kiné n'a pas demandé d'alerte d'effort.
 */
export function isEffortAtThreshold(effort: number | null, threshold: number): boolean {
	return threshold > 0 && effort !== null && effort >= threshold;
}

/** « 6/10 · 30 min », « 6/10 », « 30 min », ou « — » (séance d'avant l'effort perçu). */
export function formatEffortDuration(
	session: Pick<Session, 'effort_rpe' | 'duration_minutes'>
): string {
	const effort = parseEffort(session.effort_rpe);
	const parts: string[] = [];
	if (effort !== null) parts.push(`${effort}/10`);
	if (isValidDuration(session.duration_minutes ?? null))
		parts.push(`${session.duration_minutes} min`);
	return parts.length ? parts.join(' · ') : '—';
}

// ---------------------------------------------------------------------------------------------
// Suivi pour le kiné
// ---------------------------------------------------------------------------------------------

export interface EffortPoint {
	date: Date;
	label: string;
	effort: number | null;
	/** Minutes, null si non renseignée. */
	duration: number | null;
	load: number | null;
}

/** Effort, durée et charge de chaque séance, de la plus ancienne à la plus récente. */
export function effortSeries(sessions: readonly Session[], limit = 30): EffortPoint[] {
	return sessions
		.map((s) => ({ s, date: parsePbDate(s.performed_at) }))
		.filter((x): x is { s: Session; date: Date } => x.date !== null)
		.sort((a, b) => a.date.getTime() - b.date.getTime())
		.slice(-limit)
		.map(({ s, date }) => {
			const effort = parseEffort(s.effort_rpe);
			const duration = isValidDuration(s.duration_minutes ?? null) ? s.duration_minutes : null;
			return {
				date,
				label: formatShortDate(date),
				effort,
				duration,
				load: sessionLoad(effort, s.duration_minutes ?? 0)
			};
		});
}

export interface WeekLoad {
	/** Lundi 00:00 (heure locale). */
	start: Date;
	label: string;
	/** Somme des charges des séances renseignées. */
	load: number;
	/** Minutes cumulées (séances dont la durée est renseignée). */
	minutes: number;
	/** Séances de la semaine, et combien ont effort ET durée (charge calculable). */
	sessions: number;
	withLoad: number;
}

/**
 * Charge et minutes par semaine (lundi → dimanche), des `weeks` dernières semaines, sans
 * remonter avant la semaine de début du programme.
 */
export function weeklyLoad(
	sessions: readonly Session[],
	programStart: Date | null,
	now: Date,
	weeks = 8
): WeekLoad[] {
	const points = effortSeries(sessions, Number.POSITIVE_INFINITY);
	const current = startOfWeek(now);
	const first = programStart ? startOfWeek(programStart) : null;
	const result: WeekLoad[] = [];
	for (let k = weeks - 1; k >= 0; k--) {
		const start = new Date(current.getFullYear(), current.getMonth(), current.getDate() - 7 * k);
		if (first && start.getTime() < first.getTime()) continue;
		const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
		const inWeek = points.filter(
			(p) => p.date.getTime() >= start.getTime() && p.date.getTime() < end.getTime()
		);
		result.push({
			start,
			label: `sem. du ${formatShortDate(start)}`,
			load: inWeek.reduce((sum, p) => sum + (p.load ?? 0), 0),
			minutes: inWeek.reduce((sum, p) => sum + (p.duration ?? 0), 0),
			sessions: inWeek.length,
			withLoad: inWeek.filter((p) => p.load !== null).length
		});
	}
	return result;
}
