/**
 * Fréquence cardiaque de fin de séance (tâche B11), pour le réentraînement à l'effort.
 *
 * Le kiné décide de la demander, fixe la fourchette visée et le seuil d'alerte ; le patient
 * la mesure (poignet ou montre, comme son kiné le lui a appris) et la note. L'app ne calcule
 * aucune zone (pas de « 220 − âge » ni de Karvonen) et n'interprète pas la valeur : règle 3.
 * _Inspiration : Hansen D. et al., « Exercise intensity assessment and prescription in
 * cardiovascular rehabilitation and beyond: why and how », Eur J Prev Cardiol 2022;29(1):230-245,
 * doi:10.1093/eurjpc/zwab007
 * (intensité prescrite et suivie par la FC et l'effort perçu) ; contenu « à valider »._
 */

import { formatShortDate, parsePbDate } from './dates.ts';
import { parseEffort } from './effort.ts';
import type { Session } from './types.ts';

/** Bornes de saisie (battements par minute) : en dehors, c'est une faute de frappe. */
export const HR_MIN = 30;
export const HR_MAX = 250;

export function isValidHeartRate(value: number | null): value is number {
	return typeof value === 'number' && Number.isInteger(value) && value >= HR_MIN && value <= HR_MAX;
}

/**
 * Texte tapé par le patient → valeur. Vide = pas de mesure (`null`) ; mal écrit ou hors bornes
 * = `NaN` (le formulaire affiche l'erreur et bloque l'envoi plutôt que de perdre la valeur).
 */
export function parseHeartRate(text: string): number | null {
	const clean = text.trim();
	if (!clean) return null;
	if (!/^\d+$/.test(clean)) return Number.NaN;
	const value = Number(clean);
	return isValidHeartRate(value) ? value : Number.NaN;
}

/** Fourchette visée fixée par le kiné, en phrase pour le patient (vide si non précisée). */
export function targetText(min: number, max: number): string {
	if (min > 0 && max > 0) return `Ton kiné vise entre ${min} et ${max} battements par minute.`;
	if (max > 0) return `Ton kiné vise au plus ${max} battements par minute.`;
	if (min > 0) return `Ton kiné vise au moins ${min} battements par minute.`;
	return '';
}

/** Fourchette pour le kiné (« 100 à 120/min »), vide si non précisée. */
export function targetShort(min: number, max: number): string {
	if (min > 0 && max > 0) return `${min} à ${max}/min`;
	if (max > 0) return `≤ ${max}/min`;
	if (min > 0) return `≥ ${min}/min`;
	return '';
}

export interface HeartRateSettings {
	ask_heart_rate: boolean;
	hr_target_min: number;
	hr_target_max: number;
	hr_alert: number;
}

/** Réglages du kiné dans l'éditeur de programme : bornes et cohérence (0 = non précisé). */
export function validateHeartRateSettings(
	s: HeartRateSettings
): Partial<Record<'hr_target_min' | 'hr_target_max' | 'hr_alert', string>> {
	const errors: Partial<Record<'hr_target_min' | 'hr_target_max' | 'hr_alert', string>> = {};
	const ok = (n: number) => n === 0 || isValidHeartRate(n);
	const range = `Entre ${HR_MIN} et ${HR_MAX}, ou vide.`;
	if (!ok(s.hr_target_min)) errors.hr_target_min = range;
	if (!ok(s.hr_target_max)) errors.hr_target_max = range;
	if (!ok(s.hr_alert)) errors.hr_alert = range;
	if (!errors.hr_target_min && !errors.hr_target_max) {
		if (s.hr_target_min > 0 && s.hr_target_max > 0 && s.hr_target_min > s.hr_target_max) {
			errors.hr_target_max = 'Le haut de la fourchette doit être au-dessus du bas.';
		}
	}
	if (!s.ask_heart_rate && (s.hr_target_min || s.hr_target_max || s.hr_alert)) {
		errors.hr_alert = 'Coche « Demander la fréquence cardiaque » pour utiliser ces réglages.';
	}
	return errors;
}

export interface HeartRatePoint {
	date: Date;
	label: string;
	heartRate: number;
	/** Effort ressenti de la même séance (CR10), `null` = non noté : FC et effort se lisent ensemble. */
	effort: number | null;
}

/** Séances avec une FC de fin, de la plus ancienne à la plus récente (30 au plus). */
export function heartRateSeries(sessions: readonly Session[], limit = 30): HeartRatePoint[] {
	return sessions
		.map((s) => ({ s, date: parsePbDate(s.performed_at) }))
		.filter((x): x is { s: Session; date: Date } => x.date !== null && (x.s.heart_rate ?? 0) > 0)
		.sort((a, b) => a.date.getTime() - b.date.getTime())
		.slice(-limit)
		.map(({ s, date }) => ({
			date,
			label: formatShortDate(date),
			heartRate: s.heart_rate,
			effort: parseEffort(s.effort_rpe)
		}));
}

/** Résumé lu par les lecteurs d'écran (et texte de secours du graphique), sans jugement. */
export function heartRateSummary(
	points: readonly HeartRatePoint[],
	settings: Pick<HeartRateSettings, 'hr_target_min' | 'hr_target_max' | 'hr_alert'>
): string {
	if (points.length === 0) return 'Aucune fréquence cardiaque notée.';
	const last = points[points.length - 1];
	const values = points.map((p) => p.heartRate);
	const target = targetShort(settings.hr_target_min, settings.hr_target_max);
	return (
		`${points.length} séance(s) avec la FC de fin. Dernière : ${last.heartRate}/min ` +
		`(le ${last.label}). Plus basse : ${Math.min(...values)}/min, plus haute : ` +
		`${Math.max(...values)}/min. ` +
		(target ? `Fourchette visée : ${target}. ` : 'Pas de fourchette fixée. ') +
		(settings.hr_alert > 0
			? `Seuil d'alerte : ${settings.hr_alert}/min.`
			: "Pas de seuil d'alerte.")
	);
}
