/**
 * Réglage « afficher les récompenses » (tâche B9), gardé sur le téléphone : c'est un choix
 * personnel du patient, le kiné n'en a pas besoin. Par défaut : affichées.
 */
import { platform } from './platform.ts';

const key = (userId: string) => `rewards-hidden:${userId}`;

export function rewardsHidden(userId: string): boolean {
	return platform.storage.get(key(userId)) === '1';
}

export function setRewardsHidden(userId: string, hidden: boolean): void {
	if (hidden) platform.storage.set(key(userId), '1');
	else platform.storage.remove(key(userId));
}
