/**
 * Calcul de l'assiduité (cahier des charges, section 7.4). Fonctions pures : aucune lecture de
 * la base, tout est passé en paramètre, pour être testé facilement (adherence.test.ts).
 *
 * Toutes les valeurs sont des ratios entre 0 et 1 (affichés en %). `null` = pas calculable
 * (ex. programme pas encore commencé, aucune séance pour l'assiduité par exercice).
 */

const DAY_MS = 24 * 60 * 60 * 1000;

export type AdherenceLevel = 'good' | 'medium' | 'low';

/** 7 derniers jours : min(100 %, séances sur 7 jours / séances prévues par semaine). */
export function weeklyAdherence(
	sessionDates: Date[],
	sessionsPerWeek: number,
	now: Date
): number | null {
	if (sessionsPerWeek <= 0) return null;
	const since = now.getTime() - 7 * DAY_MS;
	const count = sessionDates.filter(
		(d) => d.getTime() > since && d.getTime() <= now.getTime()
	).length;
	return Math.min(1, count / sessionsPerWeek);
}

/**
 * Depuis le début : séances réalisées / (semaines écoulées × séances par semaine), plafonné à 100 %.
 * Les semaines écoulées sont fractionnaires (10 jours = 10/7 semaine), avec au minimum 1 semaine
 * pour ne pas afficher 0 % le premier jour d'un programme.
 */
export function overallAdherence(
	sessionDates: Date[],
	sessionsPerWeek: number,
	startDate: Date,
	now: Date
): number | null {
	if (sessionsPerWeek <= 0 || now.getTime() < startDate.getTime()) return null;
	const weeks = Math.max(1, (now.getTime() - startDate.getTime()) / (7 * DAY_MS));
	const count = sessionDates.filter(
		(d) => d.getTime() >= startDate.getTime() && d.getTime() <= now.getTime()
	).length;
	return Math.min(1, count / (weeks * sessionsPerWeek));
}

/** Par exercice : nombre de fois « fait » / nombre de séances réalisées. */
export function exerciseAdherence(timesDone: number, sessionsCount: number): number | null {
	if (sessionsCount <= 0) return null;
	return Math.min(1, timesDone / sessionsCount);
}

/** Couleur de la pastille : ≥ 80 % vert, 50–79 % orange, < 50 % rouge. */
export function adherenceLevel(ratio: number): AdherenceLevel {
	const pct = Math.round(ratio * 100);
	if (pct >= 80) return 'good';
	if (pct >= 50) return 'medium';
	return 'low';
}

export function formatPercent(ratio: number | null): string {
	return ratio === null ? '—' : `${Math.round(ratio * 100)} %`;
}
