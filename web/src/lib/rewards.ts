/**
 * Récompenses de régularité (tâche B9, « à la Duolingo », adaptée à la rééducation) — logique
 * pure, testée (rewards.test.ts). Rien n'est stocké sur le serveur : tout se recalcule à partir
 * des séances du programme actif ; une récompense obtenue ne peut donc pas être « perdue ».
 *
 * Principes de kiné (décidés avec Nathan, 17/12/2026) :
 * - on récompense le fait de SUIVRE LE PROGRAMME PRESCRIT, jamais d'en faire plus : au-delà de
 *   l'objectif de la semaine, une séance de plus ne rapporte rien (comptage plafonné) ;
 * - la série se compte en SEMAINES tenues (objectif du kiné atteint), pas en jours : les jours
 *   de repos prescrits ne cassent rien ;
 * - une semaine où le patient a dû s'arrêter à cause de la douleur (douleur au seuil du kiné,
 *   pendant un exercice ou après la séance), et la semaine qui suit, ne cassent JAMAIS la
 *   série : elles sont « gardées » ;
 * - pendant une pause décidée par le kiné (aucun exercice actif, ou pause datée B10), la série
 *   est gelée ; les jours de pause datée ne comptent pas dans l’objectif de la semaine ;
 * - première et dernière semaines incomplètes du programme : objectif au prorata des jours ;
 * - aucun classement entre patients, aucun score montré au kiné (il voit l'assiduité).
 *
 * Les semaines vont du lundi au dimanche, en heure locale du téléphone (Europe/Paris pour nos
 * patients) ; les dates sont construites jour par jour, ce qui résiste aux changements d'heure.
 */
import { parsePbDate } from './dates.ts';
import { isPausedOn, programPause } from './program-pause.ts';
import { startOfWeek, type SessionPayload } from './session-flow.ts';
import type { Program, ProgramItem, Session, SessionItem } from './types.ts';

/** Une séance vue par les récompenses. */
export interface RewardSession {
	id: string;
	date: Date;
	/** Douleur au seuil du kiné pendant un exercice ou après la séance. */
	painStop: boolean;
}

export interface RewardProgram {
	start: Date;
	/** Fin prévue (dernier jour inclus), null = pas de fin. */
	end: Date | null;
	sessionsPerWeek: number;
	/** Aucun exercice actif en ce moment (pause décidée par le kiné, ou automatique). */
	pausedNow: boolean;
	/**
	 * Pause datée décidée par le kiné (B10) : premier et dernier jour, à 0 h heure locale.
	 * Ces jours ne comptent pas dans l'objectif ; une semaine entièrement en pause est gelée.
	 */
	pause?: { start: Date; end: Date } | null;
}

export type WeekState =
	/** Objectif atteint. */
	| 'kept'
	/** Objectif non atteint, mais arrêt pour douleur : la série est gardée. */
	| 'protected'
	/** Semaine en cours, objectif pas encore atteint : rien n'est joué. */
	| 'current'
	/** Semaine en cours pendant une pause du programme : série gelée. */
	| 'paused'
	/** Semaine passée sans l'objectif : la série repart de zéro (sans reproche). */
	| 'missed';

export interface RewardWeek {
	/** Lundi 00:00, heure locale. */
	start: Date;
	/** Objectif de la semaine (au prorata pour une semaine incomplète du programme). */
	target: number;
	done: number;
	state: WeekState;
	/** Une séance de la semaine a été arrêtée / notée douloureuse. */
	painStop: boolean;
}

const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/**
 * Semaines du programme, de la première à celle en cours (ou à la dernière si le programme est
 * fini). Les semaines futures ne sont pas listées.
 */
export function programWeeks(
	sessions: readonly RewardSession[],
	program: RewardProgram,
	now: Date
): RewardWeek[] {
	const target = Math.max(1, Math.floor(program.sessionsPerWeek));
	const firstDay = dayStart(program.start);
	const lastDay = program.end ? dayStart(program.end) : null;
	const currentWeek = startOfWeek(now);
	const pause = program.pause
		? { start: dayStart(program.pause.start), end: dayStart(program.pause.end) }
		: null;
	const lastWeek =
		lastDay && startOfWeek(lastDay).getTime() < currentWeek.getTime()
			? startOfWeek(lastDay)
			: currentWeek;

	const weeks: RewardWeek[] = [];
	for (
		let start = startOfWeek(firstDay);
		start.getTime() <= lastWeek.getTime();
		start = addDays(start, 7)
	) {
		const end = addDays(start, 7);
		// Jours de la semaine où le programme court, et parmi eux ceux hors pause du kiné
		// (prorata de l'objectif).
		let programDays = 0;
		let activeDays = 0;
		for (let k = 0; k < 7; k++) {
			const day = addDays(start, k);
			if (day < firstDay) continue;
			if (lastDay && day > lastDay) continue;
			programDays++;
			if (pause && day >= pause.start && day <= pause.end) continue;
			activeDays++;
		}
		const fullyPaused = programDays > 0 && activeDays === 0;
		const counted = fullyPaused ? programDays : activeDays;
		const weekTarget = counted >= 7 ? target : Math.max(1, Math.ceil((target * counted) / 7));
		const inWeek = sessions.filter(
			(s) => s.date.getTime() >= start.getTime() && s.date.getTime() < end.getTime()
		);
		const done = inWeek.length;
		const painStop = inWeek.some((s) => s.painStop);
		const isCurrent = start.getTime() === currentWeek.getTime();

		// Douleur cette semaine OU la semaine d'avant : se reposer après une douleur, c'est
		// raisonnable, la série est gardée.
		const painBefore = weeks.length > 0 && weeks[weeks.length - 1].painStop;

		let state: WeekState;
		// Semaine entièrement en pause : gelée, même si le patient a fait des séances (on ne
		// récompense pas ce que le kiné a mis au repos, on ne le reproche pas non plus).
		if (fullyPaused) state = 'paused';
		else if (done >= weekTarget) state = 'kept';
		else if (isCurrent) state = program.pausedNow ? 'paused' : 'current';
		else if (painStop || painBefore) state = 'protected';
		else state = 'missed';
		weeks.push({ start, target: weekTarget, done, state, painStop });
	}
	return weeks;
}

/**
 * Série : nombre de semaines tenues d'affilée, en remontant depuis la plus récente. Les semaines
 * gardées (douleur), gelées (pause) ou en cours ne comptent pas mais ne cassent rien.
 */
export function weekStreak(weeks: readonly RewardWeek[]): number {
	let streak = 0;
	for (let i = weeks.length - 1; i >= 0; i--) {
		const state = weeks[i].state;
		if (state === 'kept') streak++;
		else if (state === 'missed') break;
	}
	return streak;
}

/** Séances qui comptent : au plus l'objectif plein de chaque semaine (en faire plus ne rapporte rien). */
export function countedSessions(weeks: readonly RewardWeek[], sessionsPerWeek: number): number {
	const cap = Math.max(1, Math.floor(sessionsPerWeek));
	return weeks.reduce((sum, w) => sum + Math.min(w.done, cap), 0);
}

// ---------------------------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------------------------

export type BadgeId =
	| 'premier_pas'
	| 'semaine_tenue'
	| 'dix_seances'
	| 'mois_regulier'
	| 'vingt_cinq_seances'
	| 'jusqu_au_bout';

export interface Badge {
	id: BadgeId;
	title: string;
	/** Ce qu'il faut faire, en tutoiement. */
	description: string;
	/** Pictogramme décoratif (toujours accompagné du titre). */
	icon: string;
	earned: boolean;
	current: number;
	goal: number;
}

export interface RewardSummary {
	weeks: RewardWeek[];
	/** Semaine en cours (null si le programme est terminé ou pas commencé). */
	thisWeek: RewardWeek | null;
	streak: number;
	keptWeeks: number;
	counted: number;
	badges: Badge[];
}

export function summarize(
	sessions: readonly RewardSession[],
	program: RewardProgram,
	now: Date
): RewardSummary {
	const weeks = programWeeks(sessions, program, now);
	const current = startOfWeek(now).getTime();
	const thisWeek = weeks.find((w) => w.start.getTime() === current) ?? null;
	const keptWeeks = weeks.filter((w) => w.state === 'kept').length;
	const counted = countedSessions(weeks, program.sessionsPerWeek);

	// « Jusqu'au bout » : une séance dans la dernière semaine d'un programme qui a une fin.
	const lastWeek = program.end ? startOfWeek(program.end).getTime() : null;
	const finalWeek = lastWeek === null ? null : weeks.find((w) => w.start.getTime() === lastWeek);
	const finished = finalWeek ? finalWeek.done > 0 : false;

	const badge = (
		id: BadgeId,
		title: string,
		description: string,
		icon: string,
		current: number,
		goal: number
	): Badge => ({
		id,
		title,
		description,
		icon,
		current: Math.min(current, goal),
		goal,
		earned: current >= goal
	});

	const badges = [
		badge('premier_pas', 'Premier pas', 'Fais ta première séance.', '👟', counted, 1),
		badge(
			'semaine_tenue',
			'Semaine tenue',
			'Fais toutes les séances prévues dans une semaine.',
			'💪',
			keptWeeks,
			1
		),
		badge('dix_seances', '10 séances', 'Fais 10 séances de ton programme.', '🔟', counted, 10),
		badge(
			'mois_regulier',
			'Un mois régulier',
			'Tiens 4 semaines, pas forcément d’affilée.',
			'🗓️',
			keptWeeks,
			4
		),
		badge(
			'vingt_cinq_seances',
			'25 séances',
			'Fais 25 séances de ton programme.',
			'🏅',
			counted,
			25
		)
	];
	if (program.end) {
		badges.push(
			badge(
				'jusqu_au_bout',
				'Jusqu’au bout',
				'Fais au moins une séance dans la dernière semaine de ton programme.',
				'🏁',
				finished ? 1 : 0,
				1
			)
		);
	}
	return { weeks, thisWeek, streak: weekStreak(weeks), keptWeeks, counted, badges };
}

/** Badges obtenus dans `after` mais pas dans `before` (à fêter après l'envoi d'une séance). */
export function newlyEarned(before: readonly Badge[], after: readonly Badge[]): Badge[] {
	const had = new Set(before.filter((b) => b.earned).map((b) => b.id));
	return after.filter((b) => b.earned && !had.has(b.id));
}

// ---------------------------------------------------------------------------------------------
// Messages (tutoiement, jamais de reproche, jamais d'incitation à en faire plus)
// ---------------------------------------------------------------------------------------------

export function weekMessage(week: RewardWeek | null): string {
	if (!week) return 'Ton programme n’a pas de semaine en cours.';
	const left = week.target - week.done;
	if (week.state === 'paused') {
		return 'Ton programme est en pause : ta série est gardée. Repose-toi, c’est ton kiné qui l’a prévu.';
	}
	if (left <= 0) {
		return 'Semaine tenue, bravo ! Pas besoin d’en faire plus : le repos fait partie du programme.';
	}
	if (week.painStop) {
		return 'Tu as eu mal cette semaine : écoute ton corps et parles-en à ton kiné. Ta série est gardée.';
	}
	if (week.done === 0) {
		return `Cette semaine, ton kiné a prévu ${week.target} séance${week.target > 1 ? 's' : ''}. À ton rythme !`;
	}
	return `Encore ${left} séance${left > 1 ? 's' : ''} pour tenir ta semaine.`;
}

export function streakMessage(streak: number): string {
	if (streak === 0) return 'Tiens une semaine pour lancer ta série.';
	return `${streak} semaine${streak > 1 ? 's' : ''} tenue${streak > 1 ? 's' : ''} d’affilée`;
}

// ---------------------------------------------------------------------------------------------
// Conversion des données de l'app
// ---------------------------------------------------------------------------------------------

export interface SessionLike {
	id: string;
	/** Date retenue par le serveur (arrivée de la séance). */
	performedAt: Date | null;
	painAfter: number;
	itemPains: readonly number[];
}

/**
 * Séances pour les récompenses. `localDoneAt` = date où le patient a réellement fait la séance,
 * gardée sur le téléphone quand elle a été envoyée plus tard (hors ligne) : elle remplace la
 * date d'arrivée au serveur si elle est plus ancienne, pour qu'une séance du dimanche soir
 * envoyée le lundi compte bien dans SA semaine.
 */
export function toRewardSessions(
	sessions: readonly SessionLike[],
	painThreshold: number,
	localDoneAt: Readonly<Record<string, string>> = {}
): RewardSession[] {
	const result: RewardSession[] = [];
	for (const s of sessions) {
		const local = localDoneAt[s.id] ? new Date(localDoneAt[s.id]) : null;
		const validLocal = local && Number.isFinite(local.getTime()) ? local : null;
		const date =
			validLocal && (!s.performedAt || validLocal.getTime() < s.performedAt.getTime())
				? validLocal
				: s.performedAt;
		if (!date) continue;
		const atThreshold = (p: number) => p >= painThreshold;
		result.push({
			id: s.id,
			date,
			painStop: atThreshold(s.painAfter) || s.itemPains.some(atThreshold)
		});
	}
	return result;
}

/** Données de l'app nécessaires au calcul (séances du serveur et séances en attente). */
export interface AppRewardInput {
	program: Pick<
		Program,
		'id' | 'start_date' | 'end_date' | 'sessions_per_week' | 'pain_threshold'
	> &
		Partial<Pick<Program, 'pause_start' | 'pause_end'>>;
	/** Exercices du programme (pour savoir s'il est en pause). */
	items: readonly Pick<ProgramItem, 'status'>[];
	sessions: readonly Pick<Session, 'id' | 'program' | 'performed_at' | 'pain_after'>[];
	sessionItems: readonly Pick<SessionItem, 'session' | 'pain'>[];
	/** Séances gardées sur le téléphone, pas encore envoyées. */
	pending: readonly SessionPayload[];
	localDoneAt: Readonly<Record<string, string>>;
	now: Date;
}

/**
 * Date « jour » du programme (début, fin) : PocketBase la stocke à minuit UTC ; c'est un jour du
 * calendrier, on le relit donc comme ce jour-là à 0 h, heure locale (quel que soit le fuseau).
 */
export function pbCalendarDay(value: string): Date | null {
	const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value ?? '');
	return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

/** Récompenses du programme actif, à partir des données telles que l'app les charge. */
export function summarizeApp(input: AppRewardInput): RewardSummary | null {
	const start = pbCalendarDay(input.program.start_date);
	if (!start) return null;
	const pains = new Map<string, number[]>();
	for (const si of input.sessionItems) {
		pains.set(si.session, [...(pains.get(si.session) ?? []), si.pain]);
	}
	const known = new Set(input.sessions.map((s) => s.id));
	const like: SessionLike[] = [
		...input.sessions
			.filter((s) => s.program === input.program.id)
			.map((s) => ({
				id: s.id,
				performedAt: parsePbDate(s.performed_at),
				painAfter: s.pain_after,
				itemPains: pains.get(s.id) ?? []
			})),
		// Pas encore arrivées au serveur : comptées avec leur date locale.
		...input.pending
			.filter((p) => p.session.program === input.program.id && !known.has(p.session.id))
			.map((p) => ({
				id: p.session.id,
				performedAt: null,
				painAfter: p.session.pain_after,
				itemPains: p.items.map((i) => i.pain ?? 0)
			}))
	];
	const sessions = toRewardSessions(like, input.program.pain_threshold, input.localDoneAt);
	const pause = programPause(input.program);
	const pauseDates = pause
		? { start: pbCalendarDay(pause.start)!, end: pbCalendarDay(pause.end)! }
		: null;
	return summarize(
		sessions,
		{
			start,
			end: pbCalendarDay(input.program.end_date),
			sessionsPerWeek: input.program.sessions_per_week,
			pausedNow:
				isPausedOn(pause, input.now) ||
				(input.items.length > 0 && !input.items.some((i) => i.status === 'actif')),
			pause: pauseDates
		},
		input.now
	);
}
