/**
 * Rappel « pas de séance depuis X jours » sur l'accueil du patient (idée 3, 21/12/2026).
 *
 * - Seuil = celui que le KINÉ a fixé dans le programme (`inactivity_days_alert`), le même que
 *   son alerte d'inactivité ; calcul commun `inactivity.ts` (aucun seuil inventé par l'app).
 * - Rien pendant une pause décidée par le kiné, ni quand une séance attend d'être envoyée.
 * - Message neutre, jamais culpabilisant : un constat, la séance qui attend, et l'invitation à
 *   en parler au kiné si quelque chose empêche. Ni reproche, ni score, ni « tu as manqué ».
 * - Masquable : « Masquer ce rappel » le cache jusqu'à la prochaine séance (clé `key`).
 *
 * Logique pure, testée dans idle-reminder.test.ts.
 */
import { parsePbDate } from './dates.ts';
import { idleStatus } from './inactivity.ts';
import { programPause } from './program-pause.ts';
import type { Program, Session } from './types.ts';

export interface IdleReminder {
	idleDays: number;
	hasSession: boolean;
	afterPause: boolean;
	/** Identifie « cette période sans séance » : un masquage ne vaut que pour elle. */
	key: string;
}

export function idleReminder(input: {
	program: Pick<
		Program,
		'id' | 'start_date' | 'inactivity_days_alert' | 'pause_start' | 'pause_end' | 'pause_note'
	>;
	sessions: readonly Pick<Session, 'performed_at'>[];
	/** Séances gardées sur le téléphone, pas encore envoyées (hors ligne). */
	pendingCount: number;
	now: Date;
}): IdleReminder | null {
	if (input.pendingCount > 0) return null;
	let last: Date | null = null;
	for (const s of input.sessions) {
		const d = parsePbDate(s.performed_at);
		if (d && (!last || d > last)) last = d;
	}
	const status = idleStatus({
		lastSession: last,
		programStart: parsePbDate(input.program.start_date),
		days: input.program.inactivity_days_alert,
		pause: programPause(input.program),
		now: input.now
	});
	if (!status || !status.reached) return null;
	return {
		idleDays: status.idleDays,
		hasSession: last !== null,
		afterPause: status.afterPause,
		key: [
			input.program.id,
			last?.toISOString() ?? 'debut',
			status.afterPause ? (input.program.pause_end ?? '') : ''
		].join('|')
	};
}

function days(n: number): string {
	return n === 1 ? '1 jour' : `${n} jours`;
}

/** Texte du rappel : un constat, puis l'invitation (aucun reproche). */
export function idleReminderText(r: IdleReminder): { title: string; lines: string[] } {
	const fact = r.afterPause
		? `Pas de séance depuis la fin de la pause, il y a ${days(r.idleDays)}.`
		: r.hasSession
			? r.idleDays === 1
				? 'Ta dernière séance date d’hier.'
				: `Ta dernière séance date d’il y a ${days(r.idleDays)}.`
			: `Pas encore de séance depuis le début de ton programme, il y a ${days(r.idleDays)}.`;
	return {
		title: 'Une séance quand tu peux',
		lines: [
			fact,
			'Ta séance t’attend ci-dessous, à ton rythme.',
			'Si quelque chose t’en empêche (douleur, fatigue, emploi du temps), parles-en à ton kiné : il en sera prévenu lui aussi, pour pouvoir t’aider.'
		]
	};
}
