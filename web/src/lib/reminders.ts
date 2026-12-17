/**
 * Rappels de séance (phase 7) : logique PURE, sans accès au téléphone (testée avec Vitest).
 *
 * Le patient choisit lui-même l'heure et les jours (choix de Nathan). Les rappels restent sur
 * son téléphone, ne partent jamais au serveur et ne changent rien au programme : c'est le kiné
 * qui décide du programme, le rappel n'est qu'un pense-bête.
 *
 * Le texte de la notification ne contient aucune information de santé (elle s'affiche sur
 * l'écran verrouillé, visible par d'autres personnes).
 */

import { formatPauseDay, nextDay } from './program-pause.ts';

/** Jour de la semaine, norme ISO : 1 = lundi … 7 = dimanche. */
export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface ReminderSettings {
	enabled: boolean;
	/** Heure au format « HH:MM » (24 h). */
	time: string;
	/** Jours choisis, triés, sans doublon. */
	days: IsoWeekday[];
}

/** Une notification répétée chaque semaine, prête pour @capacitor/local-notifications. */
export interface WeeklyReminder {
	id: number;
	/** Jour au format de Capacitor : 1 = DIMANCHE, 2 = lundi … 7 = samedi. */
	weekday: number;
	hour: number;
	minute: number;
}

export const ALL_DAYS: readonly IsoWeekday[] = [1, 2, 3, 4, 5, 6, 7];

export const DAY_LABELS: Record<IsoWeekday, { long: string; short: string }> = {
	1: { long: 'Lundi', short: 'lun' },
	2: { long: 'Mardi', short: 'mar' },
	3: { long: 'Mercredi', short: 'mer' },
	4: { long: 'Jeudi', short: 'jeu' },
	5: { long: 'Vendredi', short: 'ven' },
	6: { long: 'Samedi', short: 'sam' },
	7: { long: 'Dimanche', short: 'dim' }
};

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
	enabled: false,
	time: '18:00',
	days: [...ALL_DAYS]
};

/** Texte des notifications : neutre, sans donnée de santé, au tutoiement. */
export const REMINDER_TEXT = {
	title: 'KinéSuivi',
	body: 'C’est l’heure de ta séance d’exercices.'
} as const;

/**
 * Identifiants réservés aux rappels : 7001 à 7007 (un par jour ISO) et 7099 pour le test.
 * Toujours les mêmes : on peut annuler tous les rappels sans savoir lesquels existaient.
 */
const BASE_ID = 7000;
export const TEST_REMINDER_ID = 7099;
export const ALL_REMINDER_IDS: readonly number[] = [...ALL_DAYS.map((d) => BASE_ID + d)];

export function isValidTime(value: string): boolean {
	return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isIsoWeekday(value: unknown): value is IsoWeekday {
	return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 7;
}

/** Jours triés et sans doublon. */
export function normalizeDays(days: readonly number[]): IsoWeekday[] {
	return [...new Set(days.filter(isIsoWeekday))].sort((a, b) => a - b);
}

/** Lundi ISO (1…7) → jour Capacitor (dimanche = 1). */
export function toCapacitorWeekday(day: IsoWeekday): number {
	return day === 7 ? 1 : day + 1;
}

/**
 * Relit les réglages enregistrés sur le téléphone. Toute valeur abîmée (ancienne version,
 * stockage corrompu) donne les réglages par défaut, rappels DÉSACTIVÉS : on ne programme
 * jamais un rappel que le patient n'a pas choisi.
 */
export function parseReminderSettings(raw: string | null): ReminderSettings {
	if (!raw) return { ...DEFAULT_REMINDER_SETTINGS, days: [...DEFAULT_REMINDER_SETTINGS.days] };
	try {
		const data: unknown = JSON.parse(raw);
		if (typeof data !== 'object' || data === null) throw new Error();
		const { enabled, time, days } = data as Record<string, unknown>;
		if (typeof enabled !== 'boolean' || typeof time !== 'string' || !isValidTime(time)) {
			throw new Error();
		}
		if (!Array.isArray(days)) throw new Error();
		const clean = normalizeDays(days as number[]);
		return { enabled: enabled && clean.length > 0, time, days: clean };
	} catch {
		return { ...DEFAULT_REMINDER_SETTINGS, days: [...DEFAULT_REMINDER_SETTINGS.days] };
	}
}

export function serializeReminderSettings(settings: ReminderSettings): string {
	return JSON.stringify({
		enabled: settings.enabled,
		time: settings.time,
		days: normalizeDays(settings.days)
	});
}

/** Message d'erreur à montrer au patient, ou null si les réglages sont bons. */
export function validateReminderSettings(settings: ReminderSettings): string | null {
	if (!settings.enabled) return null;
	if (!isValidTime(settings.time)) return 'Choisis une heure.';
	if (normalizeDays(settings.days).length === 0) return 'Choisis au moins un jour.';
	return null;
}

/** Notifications à programmer (aucune si les rappels sont désactivés). */
export function weeklyReminders(settings: ReminderSettings): WeeklyReminder[] {
	if (!settings.enabled || !isValidTime(settings.time)) return [];
	const [hour, minute] = settings.time.split(':').map(Number) as [number, number];
	return normalizeDays(settings.days).map((day) => ({
		id: BASE_ID + day,
		weekday: toCapacitorWeekday(day),
		hour,
		minute
	}));
}

/** « 18 h 05 » (écriture française de l'heure). */
export function formatTime(time: string): string {
	if (!isValidTime(time)) return time;
	const [h, m] = time.split(':') as [string, string];
	return `${Number(h)} h ${m}`;
}

/** Résumé lisible : « tous les jours à 18 h 00 », « lun, mer et ven à 7 h 30 »… */
export function describeReminders(settings: ReminderSettings): string {
	const days = normalizeDays(settings.days);
	if (!settings.enabled || days.length === 0) return 'Rappels désactivés';
	const at = `à ${formatTime(settings.time)}`;
	if (days.length === 7) return `Tous les jours ${at}`;
	if (days.length === 5 && days.every((d) => d <= 5)) return `Du lundi au vendredi ${at}`;
	const names = days.map((d) => DAY_LABELS[d].short);
	const list =
		names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} et ${names.at(-1)}`;
	const sentence = `${list} ${at}`;
	return sentence.charAt(0).toUpperCase() + sentence.slice(1);
}

// ---------------------------------------------------------------------------
// Pause datée décidée par le kiné (tâche A11)
// ---------------------------------------------------------------------------

/**
 * Pendant une pause datée (B10), un rappel « c'est l'heure de ta séance » contredirait la
 * consigne du kiné. Or une notification hebdomadaire répétée ne sait pas « sauter » des dates.
 * Pendant (ou juste avant) une pause, on programme donc à la place des rappels DATÉS, un par
 * jour choisi, en sautant les jours de pause et en reprenant au lendemain de la pause : le
 * patient n'a rien à faire, même s'il ne rouvre pas l'app.
 *
 * Limites voulues : iOS garde au plus 64 notifications en attente, d'où un plafond de 60 ; et
 * la fenêtre s'arrête 8 semaines après la fin de la pause. À chaque ouverture de l'app, le plan
 * est recalculé (et redevient hebdomadaire une fois la pause finie).
 */
export interface PauseDays {
	/** Premier jour de pause, « AAAA-MM-JJ » (inclus). */
	start: string;
	/** Dernier jour de pause (inclus). */
	end: string;
}

export interface DatedReminder {
	id: number;
	at: Date;
}

export type ReminderPlan =
	| { mode: 'weekly'; weekly: WeeklyReminder[] }
	| { mode: 'dated'; dated: DatedReminder[]; pause: PauseDays };

const DATED_BASE_ID = 7100;
export const MAX_DATED_REMINDERS = 60;
/** Identifiants des rappels datés : 7100 à 7159 (toujours les mêmes, pour tout annuler). */
export const DATED_REMINDER_IDS: readonly number[] = Array.from(
	{ length: MAX_DATED_REMINDERS },
	(_, i) => DATED_BASE_ID + i
);
/** Une pause qui commence plus loin que ça : rappels hebdomadaires pour l'instant. */
const LOOKAHEAD_DAYS = 56;
/** Fenêtre après la fin de la pause couverte par les rappels datés. */
const AFTER_PAUSE_DAYS = 56;

/** Jour local « AAAA-MM-JJ » d'une date. */
function dayOf(date: Date): string {
	return [
		date.getFullYear(),
		String(date.getMonth() + 1).padStart(2, '0'),
		String(date.getDate()).padStart(2, '0')
	].join('-');
}

/** Jour ISO (1 = lundi … 7 = dimanche) d'une date locale. */
function isoWeekday(date: Date): IsoWeekday {
	const d = date.getDay();
	return (d === 0 ? 7 : d) as IsoWeekday;
}

/**
 * Plan des rappels pour ces réglages, la pause éventuelle du programme et l'instant présent
 * (heure du téléphone). Les dates sont construites en heure locale, jour par jour : le passage
 * à l'heure d'été ou d'hiver ne décale pas l'heure du rappel.
 */
export function planReminders(
	settings: ReminderSettings,
	pause: PauseDays | null,
	now: Date
): ReminderPlan {
	const weekly: ReminderPlan = { mode: 'weekly', weekly: weeklyReminders(settings) };
	if (!settings.enabled || !isValidTime(settings.time) || !pause) return weekly;
	const today = dayOf(now);
	const horizon = dayOf(
		new Date(now.getFullYear(), now.getMonth(), now.getDate() + LOOKAHEAD_DAYS)
	);
	if (pause.end < today || pause.start > horizon || pause.end < pause.start) return weekly;

	const [hour, minute] = settings.time.split(':').map(Number) as [number, number];
	const days = new Set(normalizeDays(settings.days));
	const dated: DatedReminder[] = [];
	for (let i = 0; dated.length < MAX_DATED_REMINDERS; i++) {
		const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i, hour, minute);
		const day = dayOf(at);
		const [y, m, d] = pause.end.split('-').map(Number) as [number, number, number];
		if (day > dayOf(new Date(y, m - 1, d + AFTER_PAUSE_DAYS))) break;
		if (!days.has(isoWeekday(at))) continue;
		if (day >= pause.start && day <= pause.end) continue;
		if (at.getTime() <= now.getTime()) continue;
		dated.push({ id: DATED_BASE_ID + dated.length, at });
	}
	return { mode: 'dated', dated, pause };
}

/**
 * Phrase pour l'écran des rappels quand une pause est en cours ou à venir (sinon null) : le
 * patient comprend pourquoi son téléphone ne sonne pas, et quand il recommencera.
 */
export function pauseReminderNote(pause: PauseDays | null, now: Date): string | null {
	if (!pause || pause.end < dayOf(now)) return null;
	const from = formatPauseDay(pause.start, false);
	const to = formatPauseDay(pause.end, false);
	const resume = formatPauseDay(nextDay(pause.end));
	return `Ton kiné a mis ton programme en pause du ${from} au ${to} : tes rappels se taisent pendant ces jours et reprennent le ${resume}.`;
}
