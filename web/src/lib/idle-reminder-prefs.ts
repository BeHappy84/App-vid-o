/**
 * Masquage du rappel « pas de séance » (idée 3), gardé sur le téléphone : le patient le cache
 * pour CETTE période sans séance ; après sa prochaine séance, un nouveau rappel pourra
 * s'afficher si le seuil du kiné est de nouveau atteint.
 */
import { platform } from './platform.ts';

const key = (userId: string) => `idle-reminder-hidden:${userId}`;

export function idleReminderHidden(userId: string, reminderKey: string): boolean {
	return platform.storage.get(key(userId)) === reminderKey;
}

export function hideIdleReminder(userId: string, reminderKey: string): void {
	platform.storage.set(key(userId), reminderKey);
}
