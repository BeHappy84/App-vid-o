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
