/**
 * Réglage « lecture facile » (tâche B8), gardé sur le téléphone : c'est un choix personnel du
 * patient, propre à son appareil (comme la taille du texte). Par défaut : désactivé.
 *
 * L'état est partagé (en-tête, séance, accueil) : un objet `$state` unique, modifié en place.
 */
import { platform } from './platform.ts';

const key = (userId: string) => `easy-read:${userId}`;

export const easyRead = $state({ on: false });

/** Relit le réglage de ce patient (à l'ouverture de l'espace patient). */
export function loadEasyRead(userId: string): void {
	easyRead.on = platform.storage.get(key(userId)) === '1';
}

export function setEasyRead(userId: string, on: boolean): void {
	easyRead.on = on;
	if (on) platform.storage.set(key(userId), '1');
	else platform.storage.remove(key(userId));
}
