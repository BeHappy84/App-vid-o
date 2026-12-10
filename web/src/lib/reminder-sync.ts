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
	REMINDER_TEXT,
	TEST_REMINDER_ID,
	parseReminderSettings,
	serializeReminderSettings,
	validateReminderSettings,
	weeklyReminders,
	type ReminderSettings
} from './reminders.ts';

export const REMINDER_STORAGE_KEY = 'reminders';
/** Délai du rappel de test : le temps de verrouiller le téléphone pour le voir arriver. */
export const TEST_DELAY_MS = 10_000;

export type SaveResult =
	| { status: 'saved'; settings: ReminderSettings }
	| { status: 'invalid'; message: string }
	/** Le patient (ou le téléphone) a refusé les notifications : rien n'est programmé. */
	| { status: 'denied' }
	| { status: 'unavailable' }
	| { status: 'error' };

export function createReminderSync(platform: Platform) {
	const load = (): ReminderSettings =>
		parseReminderSettings(platform.storage.get(REMINDER_STORAGE_KEY));

	const cancelAll = () => platform.cancelReminders([...ALL_REMINDER_IDS, TEST_REMINDER_ID]);

	return {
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
				await platform.scheduleWeeklyReminders(weeklyReminders(settings), REMINDER_TEXT);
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
				await platform.cancelReminders(ALL_REMINDER_IDS);
				await platform.scheduleWeeklyReminders(weeklyReminders(settings), REMINDER_TEXT);
			} catch (err) {
				console.warn('Rappels non reprogrammés', err);
			}
		},

		/** Déconnexion : plus aucun rappel sur ce téléphone (il peut changer de main). */
		async clear(): Promise<void> {
			platform.storage.remove(REMINDER_STORAGE_KEY);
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
}

export type ReminderSync = ReturnType<typeof createReminderSync>;

/** Instance utilisée par l'app. */
export const reminderSync: ReminderSync = createReminderSync(realPlatform);
