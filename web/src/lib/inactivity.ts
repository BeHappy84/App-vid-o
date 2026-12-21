/**
 * « Pas de séance depuis X jours », côté app (idées 19 et 3, 21/12/2026).
 *
 * Même calcul que l'alerte d'inactivité du serveur (`inactivityCheck`,
 * pb/pb_hooks/lib/alert-rules.js), avec le SEUIL FIXÉ PAR LE KINÉ dans le programme
 * (`inactivity_days_alert`) : jamais de seuil inventé par l'app. La concordance des deux est
 * vérifiée par inactivity.test.ts sur une série de cas.
 *
 * - Décompte depuis la dernière séance, sinon depuis le début du programme.
 * - Pause datée du kiné (B10) : rien pendant la pause ; après, le décompte repart du lendemain
 *   de la fin de pause.
 *
 * Fonction pure : le tableau de bord du kiné s'en sert pour son filtre « sans séance », et
 * l'accueil du patient pour un rappel neutre.
 */
import type { ProgramPause } from './program-pause.ts';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface IdleInput {
	lastSession: Date | null;
	programStart: Date | null;
	/** Seuil du kiné, en jours (`programs.inactivity_days_alert`) ; 0 ou moins = aucun. */
	days: number;
	pause: ProgramPause | null;
	now: Date;
}

export interface IdleStatus {
	/** Jours entiers écoulés depuis la référence (dernière séance, début, fin de pause). */
	idleDays: number;
	/** Seuil du kiné atteint (idleDays ≥ days), jamais pendant une pause. */
	reached: boolean;
	/** Le programme est en pause aujourd'hui (décidée par le kiné). */
	paused: boolean;
	/** Le décompte part de la fin de la pause. */
	afterPause: boolean;
	/** Le seuil du kiné, rappelé pour l'affichage. */
	days: number;
}

/** Jour local « AAAA-MM-JJ » (heure du téléphone, comme `localDay` du serveur à Paris). */
function localDay(d: Date): string {
	const y = d.getFullYear();
	const m = String(d.getMonth() + 1).padStart(2, '0');
	const day = String(d.getDate()).padStart(2, '0');
	return `${y}-${m}-${day}`;
}

/** Lendemain de la fin de pause, à minuit local (même règle que `programPause` du serveur). */
function resumeDate(pause: ProgramPause): Date {
	const [y, m, d] = pause.end.split('-').map(Number);
	return new Date(y, m - 1, d + 1);
}

/** État d'inactivité, ou null s'il n'y a ni séance ni début de programme, ou aucun seuil. */
export function idleStatus(input: IdleInput): IdleStatus | null {
	let since = input.lastSession ?? input.programStart;
	if (!since || !(input.days > 0)) return null;
	const base = { days: input.days };
	const pause = input.pause;
	let afterPause = false;
	if (pause) {
		const today = localDay(input.now);
		if (today >= pause.start && today <= pause.end) {
			return { ...base, idleDays: 0, reached: false, paused: true, afterPause: false };
		}
		const resume = resumeDate(pause);
		if (today > pause.end && resume.getTime() > since.getTime()) {
			since = resume;
			afterPause = true;
		}
	}
	const idleDays = Math.max(0, Math.floor((input.now.getTime() - since.getTime()) / DAY_MS));
	return { ...base, idleDays, reached: idleDays >= input.days, paused: false, afterPause };
}
