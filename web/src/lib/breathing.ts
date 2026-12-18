/**
 * Essoufflement et saturation de fin de séance (tâche B12) — réadaptation respiratoire.
 * Logique pure, testée.
 *
 * Le kiné décide de demander l'essoufflement (échelle de Borg sur 10) et/ou la saturation lue
 * sur un oxymètre de pouls, et fixe s'il le veut un seuil d'alerte pour chacun. Le patient
 * note ; l'app enregistre, montre au kiné et n'alerte que selon SES seuils. Elle ne juge
 * jamais une valeur (pas de « normale », pas de couleur) et n'en déduit rien : règle 3.
 *
 * Sources (contenu « à valider » par Nathan) :
 * - Borg GA. Psychophysical bases of perceived exertion. Med Sci Sports Exerc.
 *   1982;14(5):377-381. doi:10.1249/00005768-198205000-00012 (échelle CR10, aussi utilisée
 *   pour l'essoufflement).
 * - HAS. Référentiel « Prescription d'activité physique et sportive — BPCO » (2018) : dyspnée
 *   suivie avec une échelle de Borg sur 10 ; saturation surveillée pendant le réentraînement.
 * - Spruit MA, Singh SJ, Garvey C, et al. An official American Thoracic Society/European
 *   Respiratory Society statement: key concepts and advances in pulmonary rehabilitation.
 *   Am J Respir Crit Care Med. 2013;188(8):e13-e64. doi:10.1164/rccm.201309-1634ST
 */
import { formatShortDate, parsePbDate } from './dates.ts';
import { cr10Levels, parseEffort, type EffortLevel } from './effort.ts';
import type { Session } from './types.ts';

/**
 * Libellés de l'échelle de Borg appliquée à l'essoufflement (traduction de travail, à faire
 * valider : « nothing at all, very slight, slight, moderate, somewhat severe, severe, very
 * severe, maximal »).
 */
const DYSPNEA_LABELS: Record<number, string> = {
	0: 'Pas du tout',
	1: 'Très léger',
	2: 'Léger',
	3: 'Modéré',
	4: 'Un peu fort',
	5: 'Fort',
	7: 'Très fort',
	10: 'Maximal'
};

export const DYSPNEA_LEVELS: readonly EffortLevel[] = cr10Levels(DYSPNEA_LABELS);

/** Bornes de saisie de la saturation (%) : en dehors, c'est une faute de frappe. */
export const SPO2_MIN = 70;
export const SPO2_MAX = 100;
/** Seuil d'alerte possible (« alerte si la saturation est au plus … »). */
export const SPO2_ALERT_MAX = 99;

export function isValidSpo2(value: number | null): value is number {
	return (
		typeof value === 'number' && Number.isInteger(value) && value >= SPO2_MIN && value <= SPO2_MAX
	);
}

/** Texte tapé → valeur. Vide = pas de mesure (`null`) ; mal écrit ou hors bornes = `NaN`. */
export function parseSpo2(text: string): number | null {
	const clean = text.trim().replace(/\s*%$/, '');
	if (!clean) return null;
	if (!/^\d+$/.test(clean)) return Number.NaN;
	const value = Number(clean);
	return isValidSpo2(value) ? value : Number.NaN;
}

export interface BreathingSettings {
	ask_dyspnea: boolean;
	dyspnea_alert: number;
	ask_spo2: boolean;
	spo2_alert: number;
}

type BreathingErrors = Partial<Record<'dyspnea_alert' | 'spo2_alert', string>>;

/** Réglages du kiné dans l'éditeur de programme (0 = pas d'alerte). */
export function validateBreathingSettings(s: BreathingSettings): BreathingErrors {
	const errors: BreathingErrors = {};
	const d = s.dyspnea_alert;
	if (!(Number.isInteger(d) && d >= 0 && d <= 10)) errors.dyspnea_alert = 'Entre 1 et 10, ou vide.';
	else if (d > 0 && !s.ask_dyspnea) {
		errors.dyspnea_alert = 'Coche « Demander l’essoufflement » pour utiliser ce seuil.';
	}
	const o = s.spo2_alert;
	if (!(Number.isInteger(o) && (o === 0 || (o >= SPO2_MIN && o <= SPO2_ALERT_MAX)))) {
		errors.spo2_alert = `Entre ${SPO2_MIN} et ${SPO2_ALERT_MAX}, ou vide.`;
	} else if (o > 0 && !s.ask_spo2) {
		errors.spo2_alert = 'Coche « Demander la saturation » pour utiliser ce seuil.';
	}
	return errors;
}

export interface BreathingPoint {
	date: Date;
	label: string;
	/** Essoufflement (0-10), `null` = non noté. */
	dyspnea: number | null;
	/** Saturation (%), `null` = non notée. */
	spo2: number | null;
}

/** Séances avec un essoufflement ou une saturation, de la plus ancienne à la plus récente. */
export function breathingSeries(sessions: readonly Session[], limit = 30): BreathingPoint[] {
	return sessions
		.map((s) => ({ s, date: parsePbDate(s.performed_at) }))
		.filter((x): x is { s: Session; date: Date } => x.date !== null)
		.map(({ s, date }) => ({
			date,
			label: formatShortDate(date),
			dyspnea: parseEffort(s.dyspnea),
			spo2: (s.spo2 ?? 0) > 0 ? s.spo2 : null
		}))
		.filter((p) => p.dyspnea !== null || p.spo2 !== null)
		.sort((a, b) => a.date.getTime() - b.date.getTime())
		.slice(-limit);
}

/** Résumé pour les lecteurs d'écran et texte de secours du graphique, sans jugement. */
export function breathingSummary(
	points: readonly BreathingPoint[],
	settings: Pick<BreathingSettings, 'dyspnea_alert' | 'spo2_alert'>
): string {
	if (points.length === 0) return 'Aucun essoufflement ni saturation notés.';
	const parts: string[] = [`${points.length} séance(s) avec ces mesures.`];
	const dys = points.filter((p) => p.dyspnea !== null);
	if (dys.length) {
		const last = dys[dys.length - 1];
		parts.push(`Dernier essoufflement : ${last.dyspnea}/10 (le ${last.label}).`);
	}
	const sat = points.map((p) => p.spo2).filter((v): v is number => v !== null);
	if (sat.length) {
		const last = [...points].reverse().find((p) => p.spo2 !== null)!;
		parts.push(
			`Dernière saturation : ${last.spo2} % (le ${last.label}), plus basse : ${Math.min(...sat)} %.`
		);
	}
	parts.push(
		settings.dyspnea_alert > 0
			? `Seuil d'essoufflement : ${settings.dyspnea_alert}/10.`
			: "Pas de seuil d'essoufflement."
	);
	parts.push(
		settings.spo2_alert > 0
			? `Seuil de saturation : ${settings.spo2_alert} % ou moins.`
			: 'Pas de seuil de saturation.'
	);
	return parts.join(' ');
}

/**
 * Mesures de fin d'une séance, en texte court (« FC 118/min · essoufflement 4/10 · saturation
 * 93 % »), vide si aucune : pour les listes de séances du kiné, du rapport et de l'historique.
 */
export function formatEndMeasures(
	session: Pick<Session, 'heart_rate' | 'dyspnea' | 'spo2'>,
	heartRateWord = 'FC'
): string {
	const parts: string[] = [];
	if ((session.heart_rate ?? 0) > 0) parts.push(`${heartRateWord} ${session.heart_rate}/min`);
	const dyspnea = parseEffort(session.dyspnea);
	if (dyspnea !== null) parts.push(`essoufflement ${dyspnea}/10`);
	if ((session.spo2 ?? 0) > 0) parts.push(`saturation ${session.spo2} %`);
	return parts.join(' · ');
}
