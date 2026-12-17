/**
 * Rappels de séance : enregistrement des réglages sur le téléphone et programmation des
 * notifications, via la couche plateforme (testable avec un faux plugin).
 *
 * Règle de robustesse : à chaque enregistrement, on ANNULE tous les rappels connus (identifiants
 * fixes) avant de reprogrammer. Il ne peut donc jamais rester un rappel d'un ancien réglage.
 */
import { platform as realPlatform, type Platform } from './platform.ts';
import {
	ALL_REMINDER_IDS,
	DATED_REMINDER_IDS,
	planReminders,
	type PauseDays,
	REMINDER_TEXT,
	TEST_REMINDER_ID,
	parseReminderSettings,
	serializeReminderSettings,
	validateReminderSettings,
	type ReminderSettings
} from './reminders.ts';

export const REMINDER_STORAGE_KEY = 'reminders';
/** Dernière pause datée connue du programme (A11) : le téléphone s'en souvient pour
 * reprogrammer les rappels même quand le programme n'est pas chargé. */
export const REMINDER_PAUSE_KEY = 'reminders-pause';
/** Délai du rappel de test : le temps de verrouiller le téléphone pour le voir arriver. */
export const TEST_DELAY_MS = 10_000;

export type SaveResult =
	| { status: 'saved'; settings: ReminderSettings }
	| { status: 'invalid'; message: string }
	/** Le patient (ou le téléphone) a refusé les notifications : rien n'est programmé. */
	| { status: 'denied' }
	| { status: 'unavailable' }
	| { status: 'error' };

/** Pause enregistrée, ou null si absente ou abîmée (dans le doute : rappels habituels). */
function parsePause(raw: string | null): PauseDays | null {
	if (!raw) return null;
	try {
		const data = JSON.parse(raw) as Partial<PauseDays> | null;
		const ok = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
		return data && ok(data.start) && ok(data.end) ? { start: data.start, end: data.end } : null;
	} catch {
		return null;
	}
}

export function createReminderSync(platform: Platform, now: () => Date = () => new Date()) {
	const load = (): ReminderSettings =>
		parseReminderSettings(platform.storage.get(REMINDER_STORAGE_KEY));
	const loadPause = (): PauseDays | null => parsePause(platform.storage.get(REMINDER_PAUSE_KEY));

	const ALL_IDS = [...ALL_REMINDER_IDS, ...DATED_REMINDER_IDS];
	const cancelAll = () => platform.cancelReminders([...ALL_IDS, TEST_REMINDER_ID]);

	/** Programme le plan voulu (hebdomadaire, ou daté autour d'une pause). */
	async function schedule(settings: ReminderSettings): Promise<void> {
		const plan = planReminders(settings, loadPause(), now());
		if (plan.mode === 'weekly') await platform.scheduleWeeklyReminders(plan.weekly, REMINDER_TEXT);
		else await platform.scheduleDatedReminders(plan.dated, REMINDER_TEXT);
	}

	const api = {
		available: platform.canScheduleReminders,
		load,

		/** Enregistre les réglages et (re)programme les notifications. */
		async save(settings: ReminderSettings): Promise<SaveResult> {
			if (!platform.canScheduleReminders) return { status: 'unavailable' };
			const message = validateReminderSettings(settings);
			if (message) return { status: 'invalid', message };
			try {
				if (settings.enabled) {
					const permission = await platform.reminderPermission(true);
					if (permission === 'unavailable') return { status: 'unavailable' };
					if (permission !== 'granted') return { status: 'denied' };
				}
				await cancelAll();
				await schedule(settings);
				const saved = parseReminderSettings(serializeReminderSettings(settings));
				platform.storage.set(REMINDER_STORAGE_KEY, serializeReminderSettings(saved));
				return { status: 'saved', settings: saved };
			} catch (err) {
				console.warn('Rappels non programmés', err);
				return { status: 'error' };
			}
		},

		/**
		 * Au démarrage de l'espace patient : reprogramme les rappels enregistrés (après une mise
		 * à jour de l'app, par exemple). Ne demande JAMAIS l'autorisation à ce moment-là.
		 */
		async resync(): Promise<void> {
			const settings = load();
			if (!platform.canScheduleReminders || !settings.enabled) return;
			try {
				if ((await platform.reminderPermission(false)) !== 'granted') return;
				await platform.cancelReminders(ALL_IDS);
				await schedule(settings);
			} catch (err) {
				console.warn('Rappels non reprogrammés', err);
			}
		},

		/** Pause datée connue du téléphone (pour l'écran des rappels). */
		pause: loadPause,

		/**
		 * L'accueil transmet la pause datée du programme (ou null). Si elle a changé (le kiné
		 * vient d'en poser, d'en modifier ou d'en retirer une), les rappels sont reprogrammés.
		 */
		async setPause(pause: PauseDays | null): Promise<void> {
			const before = platform.storage.get(REMINDER_PAUSE_KEY);
			const after = pause ? JSON.stringify({ start: pause.start, end: pause.end }) : null;
			if (before === after) return;
			if (after) platform.storage.set(REMINDER_PAUSE_KEY, after);
			else platform.storage.remove(REMINDER_PAUSE_KEY);
			await api.resync();
		},

		/** Déconnexion : plus aucun rappel sur ce téléphone (il peut changer de main). */
		async clear(): Promise<void> {
			platform.storage.remove(REMINDER_STORAGE_KEY);
			platform.storage.remove(REMINDER_PAUSE_KEY);
			if (!platform.canScheduleReminders) return;
			try {
				await cancelAll();
			} catch (err) {
				console.warn('Rappels non annulés', err);
			}
		},

		/** Une notification d'essai dans quelques secondes. */
		async test(): Promise<'scheduled' | 'denied' | 'unavailable' | 'error'> {
			if (!platform.canScheduleReminders) return 'unavailable';
			try {
				const permission = await platform.reminderPermission(true);
				if (permission === 'unavailable') return 'unavailable';
				if (permission !== 'granted') return 'denied';
				await platform.scheduleTestReminder(TEST_REMINDER_ID, TEST_DELAY_MS, REMINDER_TEXT);
				return 'scheduled';
			} catch (err) {
				console.warn('Rappel de test non programmé', err);
				return 'error';
			}
		}
	};
	return api;
}

export type ReminderSync = ReturnType<typeof createReminderSync>;

/** Instance utilisée par l'app. */
export const reminderSync: ReminderSync = createReminderSync(realPlatform);
