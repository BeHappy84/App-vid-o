/**
 * Guide vocal de la séance (tâche B3) : phrases courtes annoncées aux moments clés, pour le
 * patient qui pose son téléphone et ne regarde pas l'écran pendant l'exercice.
 *
 * Fonctions pures (testées) : elles ne disent que ce que l'écran affiche déjà (exercice,
 * dosage prescrit par le kiné, séries, repos, message d'arrêt), en mots simples et sans
 * symbole (pas de « × » ni « s », mal lus par les voix de synthèse). Aucun conseil ajouté.
 */
import { easyDosage, type EasyDosageInput } from './easy-read.ts';
import type { Side } from './types.ts';

const plural = (n: number, word: string, many = `${word}s`) => `${n} ${n > 1 ? many : word}`;

/** Durée en toutes lettres pour la voix (« 1 minute et 30 secondes »). */
export function spokenDuration(seconds: number): string {
	if (seconds < 60) return plural(seconds, 'seconde');
	const min = Math.floor(seconds / 60);
	const s = seconds % 60;
	return s ? `${plural(min, 'minute')} et ${plural(s, 'seconde')}` : plural(min, 'minute');
}

const SIDE_SPOKEN: Partial<Record<Side, string>> = {
	gauche: 'Côté gauche.',
	droite: 'Côté droit.',
	les_deux: 'Fais les deux côtés.'
};

export interface ExerciseAnnounceInput extends EasyDosageInput {
	index: number;
	count: number;
	title: string;
	side: Side;
}

/** À l'arrivée sur un exercice : rang, nom, dosage prescrit, côté. */
export function announceExercise(input: ExerciseAnnounceInput): string {
	const parts = [`Exercice ${input.index + 1} sur ${input.count}.`, `${input.title}.`];
	parts.push(...easyDosage(input));
	const side = SIDE_SPOKEN[input.side];
	if (side) parts.push(side);
	return parts.join(' ');
}

/**
 * Série notée « faite » : où on en est, puis le repos (s'il y en a un) ou la suite.
 * `restSeconds` = 0 quand aucun repos ne démarre (dernière série, repos non prescrit).
 */
export function announceSetDone(setsDone: number, sets: number, restSeconds: number): string {
	if (setsDone >= sets) {
		return sets > 1
			? `Bravo, les ${sets} séries sont faites. Touche « Fait » pour passer à la suite.`
			: 'Bravo, c’est fait. Touche « Fait » pour passer à la suite.';
	}
	const done = `Série ${setsDone} sur ${sets} faite.`;
	return restSeconds > 0 ? `${done} Repose-toi ${spokenDuration(restSeconds)}.` : done;
}

/** Fin du repos : la série suivante peut commencer. */
export function announceRestEnd(nextSet: number, sets: number): string {
	return `Repos terminé. C’est reparti : série ${nextSet} sur ${sets}.`;
}

/** Début et fin du chrono de maintien. */
export function announceHoldStart(seconds: number): string {
	return `Tiens la position ${spokenDuration(seconds)}.`;
}

export const HOLD_END = 'Tu peux relâcher.';

/** Douleur au seuil du kiné : le même message que l'écran (règle du projet). */
export const PAIN_STOP = 'Arrête cet exercice et contacte ton kiné.';
