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

/**
 * Guide vocal de séance (B3) : annonces aux moments clés (exercice, série faite, fin du
 * repos). Réglage de ce patient sur ce téléphone, désactivé par défaut (une voix qui parle
 * sans prévenir surprend, en salle d'attente par exemple).
 */
const voiceKey = (userId: string) => `voice-guide:${userId}`;

export const voiceGuide = $state({ on: false });

export function loadVoiceGuide(userId: string): void {
	voiceGuide.on = platform.storage.get(voiceKey(userId)) === '1';
}

export function setVoiceGuide(userId: string, on: boolean): void {
	voiceGuide.on = on;
	if (on) platform.storage.set(voiceKey(userId), '1');
	else platform.storage.remove(voiceKey(userId));
}
