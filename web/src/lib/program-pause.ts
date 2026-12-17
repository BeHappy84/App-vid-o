/**
 * Pause de programme datée, décidée par le kiné (tâche B10).
 *
 * Le kiné écrit « pause du 20 au 27, reprise après la consultation » dans l'éditeur de
 * programme. L'app ne fait qu'en tirer les conséquences qu'il a choisies :
 * - le patient voit « programme en pause jusqu'au … » et le mot du kiné ;
 * - pas d'alerte d'inactivité pendant la pause (côté serveur, `pb_hooks/lib/alert-rules.js`) ;
 * - la série de régularité est gelée sur les jours de pause (`rewards.ts`).
 * Elle ne pose JAMAIS de pause d'elle-même (règle 3 du projet).
 *
 * Les jours sont des jours du calendrier « AAAA-MM-JJ » (stockés à minuit UTC, comme le début
 * et la fin du programme). Fonctions pures, testées dans program-pause.test.ts.
 */
import { dayToPb, pbToDay, todayDay } from './dates.ts';
import type { Program } from './types.ts';

export type PauseFields = Pick<Program, 'pause_start' | 'pause_end' | 'pause_note'>;

export interface ProgramPause {
	/** Premier jour de pause (inclus), « AAAA-MM-JJ ». */
	start: string;
	/** Dernier jour de pause (inclus). */
	end: string;
	/** Mot du kiné pour le patient (peut être vide). */
	note: string;
}

export type PauseStatus = 'a_venir' | 'en_cours' | 'finie';

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Pause du programme, ou null si absente ou incohérente (dans le doute : pas de pause). */
export function programPause(fields: Partial<PauseFields>): ProgramPause | null {
	const start = pbToDay(fields.pause_start ?? '');
	const end = pbToDay(fields.pause_end ?? '');
	if (!DAY_RE.test(start) || !DAY_RE.test(end) || end < start) return null;
	return { start, end, note: (fields.pause_note ?? '').trim() };
}

export function pauseStatus(pause: ProgramPause, today: string): PauseStatus {
	if (today < pause.start) return 'a_venir';
	if (today > pause.end) return 'finie';
	return 'en_cours';
}

/** Le jour (« AAAA-MM-JJ ») tombe-t-il dans la pause ? */
export function isDayInPause(day: string, pause: ProgramPause | null): boolean {
	return pause !== null && day >= pause.start && day <= pause.end;
}

/** Programme en pause aujourd'hui (jour du téléphone) ? */
export function isPausedOn(pause: ProgramPause | null, now: Date): boolean {
	return pause !== null && pauseStatus(pause, todayDay(now)) === 'en_cours';
}

const longDay = new Intl.DateTimeFormat('fr-FR', {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	timeZone: 'UTC'
});
const shortDay = new Intl.DateTimeFormat('fr-FR', {
	day: 'numeric',
	month: 'long',
	timeZone: 'UTC'
});

/** « mercredi 23 décembre » (jour du calendrier, quel que soit le fuseau). */
export function formatPauseDay(day: string, withWeekday = true): string {
	const d = new Date(`${day}T00:00:00Z`);
	return (withWeekday ? longDay : shortDay).format(d);
}

/** Lendemain d'un jour « AAAA-MM-JJ ». */
export function nextDay(day: string): string {
	const d = new Date(`${day}T00:00:00Z`);
	d.setUTCDate(d.getUTCDate() + 1);
	return d.toISOString().slice(0, 10);
}

/**
 * Phrase pour le patient (tutoiement), ou null si rien à dire (pas de pause, ou pause finie).
 * Une pause à venir est annoncée pour que le patient ne soit pas surpris.
 */
export function patientPauseMessage(pause: ProgramPause | null, now: Date): string | null {
	if (!pause) return null;
	const status = pauseStatus(pause, todayDay(now));
	if (status === 'finie') return null;
	if (status === 'a_venir') {
		return `Ton kiné a prévu une pause de ton programme du ${formatPauseDay(pause.start, false)} au ${formatPauseDay(pause.end, false)}.`;
	}
	return `Ton kiné a mis ton programme en pause jusqu’au ${formatPauseDay(pause.end)} inclus. Reprise le ${formatPauseDay(nextDay(pause.end))}.`;
}

/** Résumé pour le kiné : « Pause du 20 au 27 décembre (en cours) ». */
export function kinePauseSummary(pause: ProgramPause | null, now: Date): string | null {
	if (!pause) return null;
	const status = pauseStatus(pause, todayDay(now));
	const label = { a_venir: 'à venir', en_cours: 'en cours', finie: 'terminée' }[status];
	return `Pause du ${formatPauseDay(pause.start, false)} au ${formatPauseDay(pause.end, false)} (${label})`;
}

/**
 * Vérification de la saisie du kiné (« AAAA-MM-JJ » des champs date). Renvoie un message par
 * champ fautif. Les deux dates vides = pas de pause (valide).
 */
export function validatePause(
	start: string,
	end: string,
	note: string
): Partial<Record<'pause_start' | 'pause_end' | 'pause_note', string>> {
	const errors: Partial<Record<'pause_start' | 'pause_end' | 'pause_note', string>> = {};
	if (start && !end) errors.pause_end = 'Indique le dernier jour de la pause.';
	if (end && !start) errors.pause_start = 'Indique le premier jour de la pause.';
	if (start && end && end < start)
		errors.pause_end = 'La fin de la pause doit être après son début.';
	if (!start && !end && note.trim()) {
		errors.pause_start = 'Indique les dates de la pause, ou efface le message.';
	}
	if (note.trim().length > 200) errors.pause_note = '200 caractères au plus.';
	return errors;
}

/** Valeurs à enregistrer (dates PocketBase ; tout vide = pas de pause). */
export function pauseToPb(start: string, end: string, note: string): PauseFields {
	if (!start || !end) return { pause_start: '', pause_end: '', pause_note: '' };
	return { pause_start: dayToPb(start), pause_end: dayToPb(end), pause_note: note.trim() };
}
