/**
 * Séance d'endurance fractionnée guidée (idée 8, 21/12/2026) : marche, vélo… en alternant
 * « actif » et « récupération », comme le kiné l'a écrit (ex. 6 × (3 min actif / 2 min récup)).
 *
 * L'entraînement par intervalles fait partie des modalités décrites en réadaptation cardiaque
 * (EAPC, Ambrosetti 2021) et respiratoire (ATS/ERS, Spruit 2013) ; l'ACSM (Garber 2011) décrit
 * l'endurance par durée, fréquence et intensité.
 *
 * Règle 3 (le kiné décide) : l'app ne fixe JAMAIS l'intensité ni les durées. Elle découpe le
 * temps prescrit, chronomètre et annonce les changements ; l'intensité visée est la consigne
 * écrite par le kiné. Effort perçu et fréquence cardiaque sont demandés à la fin de la séance,
 * selon les réglages du programme (comme pour toute séance).
 *
 * Fonctions pures, testées dans intervals.test.ts.
 */
import type { ProgramItem } from './types.ts';

export type PhaseKind = 'echauffement' | 'actif' | 'recup' | 'retour';

export interface Phase {
	kind: PhaseKind;
	seconds: number;
	/** Rang de l'intervalle (1…n) pour « actif » et « récup », 0 sinon. */
	interval: number;
}

export type IntervalDosage = Pick<ProgramItem, 'sets' | 'rest_seconds'> &
	Partial<Pick<ProgramItem, 'work_seconds' | 'warmup_minutes' | 'cooldown_minutes'>>;

export const PHASE_LABELS: Record<PhaseKind, string> = {
	echauffement: 'Échauffement',
	actif: 'Actif',
	recup: 'Récupération',
	retour: 'Retour au calme'
};

/** Un exercice est « fractionné » quand le kiné a donné une durée de phase active. */
export function isIntervalItem(item: Partial<Pick<ProgramItem, 'work_seconds'>>): boolean {
	return (item.work_seconds ?? 0) > 0;
}

/**
 * Déroulé : échauffement, puis n × (actif, récupération), sans récupération après le dernier
 * intervalle, puis retour au calme. Une durée à 0 = étape absente.
 */
export function intervalPlan(d: IntervalDosage): Phase[] {
	const plan: Phase[] = [];
	const warm = Math.max(0, Math.round((d.warmup_minutes ?? 0) * 60));
	const cool = Math.max(0, Math.round((d.cooldown_minutes ?? 0) * 60));
	const work = Math.max(0, d.work_seconds ?? 0);
	if (warm > 0) plan.push({ kind: 'echauffement', seconds: warm, interval: 0 });
	if (work > 0) {
		for (let i = 1; i <= d.sets; i++) {
			plan.push({ kind: 'actif', seconds: work, interval: i });
			if (i < d.sets && d.rest_seconds > 0)
				plan.push({ kind: 'recup', seconds: d.rest_seconds, interval: i });
		}
	}
	if (cool > 0) plan.push({ kind: 'retour', seconds: cool, interval: 0 });
	return plan;
}

export function planSeconds(plan: readonly Phase[]): number {
	return plan.reduce((sum, p) => sum + p.seconds, 0);
}

/** Début (en secondes depuis le départ) de chaque étape. */
export function phaseStarts(plan: readonly Phase[]): number[] {
	const starts: number[] = [];
	let t = 0;
	for (const p of plan) {
		starts.push(t);
		t += p.seconds;
	}
	return starts;
}

export interface TimerState {
	/** Étape en cours (index dans le plan), plan.length quand tout est fini. */
	index: number;
	/** Secondes restantes dans l'étape en cours (arrondies au-dessus). */
	remaining: number;
	/** Intervalles actifs entièrement faits. */
	activeDone: number;
	done: boolean;
}

/** État du minuteur après `elapsed` secondes de déroulé (pauses non comptées). */
export function stateAt(plan: readonly Phase[], elapsed: number): TimerState {
	const starts = phaseStarts(plan);
	let activeDone = 0;
	for (let i = 0; i < plan.length; i++) {
		const end = starts[i] + plan[i].seconds;
		if (elapsed < end) {
			return {
				index: i,
				remaining: Math.max(1, Math.ceil(end - elapsed)),
				activeDone,
				done: false
			};
		}
		if (plan[i].kind === 'actif') activeDone++;
	}
	return { index: plan.length, remaining: 0, activeDone, done: true };
}

/** Nombre d'intervalles actifs du plan. */
export function activeCount(plan: readonly Phase[]): number {
	return plan.filter((p) => p.kind === 'actif').length;
}

// ---------------------------------------------------------------------------------------------
// Textes : écran et voix (la voix ne dit que ce que l'écran affiche, sans symbole)
// ---------------------------------------------------------------------------------------------

/** « 3 min », « 45 s », « 1 min 30 s ». */
export function shortDuration(seconds: number): string {
	if (seconds < 60) return `${seconds} s`;
	const m = Math.floor(seconds / 60);
	const s = seconds % 60;
	return s ? `${m} min ${s} s` : `${m} min`;
}

/** « 6 × (3 min actif / 2 min récup) · échauffement 5 min · retour au calme 5 min ». */
export function formatIntervals(d: IntervalDosage): string {
	const work = shortDuration(d.work_seconds ?? 0);
	const core =
		d.rest_seconds > 0
			? `${d.sets} × (${work} actif / ${shortDuration(d.rest_seconds)} récup)`
			: `${d.sets} × ${work} actif`;
	const parts = [core];
	if ((d.warmup_minutes ?? 0) > 0) parts.push(`échauffement ${d.warmup_minutes} min`);
	if ((d.cooldown_minutes ?? 0) > 0) parts.push(`retour au calme ${d.cooldown_minutes} min`);
	return parts.join(' · ');
}

/** « 03:00 » (chrono affiché). */
export function formatClock(seconds: number): string {
	const s = Math.max(0, Math.ceil(seconds));
	const m = Math.floor(s / 60);
	return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

/** Durée pour la voix (« 3 minutes », « 1 minute et 30 secondes »). */
export function spokenSeconds(seconds: number): string {
	if (seconds < 60) return plural(seconds, 'seconde');
	const m = Math.floor(seconds / 60);
	const s = seconds % 60;
	return s ? `${plural(m, 'minute')} et ${plural(s, 'seconde')}` : plural(m, 'minute');
}

/** Phrase dite en entrant dans une étape. */
export function announcePhase(plan: readonly Phase[], index: number): string {
	const p = plan[index];
	if (!p) return 'Fractionné terminé. Bravo. Touche « Fait » pour passer à la suite.';
	const total = activeCount(plan);
	const time = spokenSeconds(p.seconds);
	switch (p.kind) {
		case 'echauffement':
			return `Échauffement, ${time}.`;
		case 'actif':
			return `Actif, intervalle ${p.interval} sur ${total}, ${time}. À l’intensité indiquée par ton kiné.`;
		case 'recup':
			return `Récupération, ${time}.`;
		case 'retour':
			return `Retour au calme, ${time}.`;
	}
}

/** Phrase dite 10 secondes avant la fin d'une étape suivie d'une autre (0 = rien). */
export const WARNING_SECONDS = 10;
export function announceSoon(plan: readonly Phase[], index: number): string | null {
	const next = plan[index + 1];
	const current = plan[index];
	if (!current || !next || current.seconds <= WARNING_SECONDS * 2) return null;
	return `Dans ${WARNING_SECONDS} secondes : ${PHASE_LABELS[next.kind].toLowerCase()}.`;
}

/** Ce que le patient doit faire, en phrases simples (lecture facile, voix). */
export function easyIntervals(d: IntervalDosage): string[] {
	const lines: string[] = [];
	const warm = d.warmup_minutes ?? 0;
	const cool = d.cooldown_minutes ?? 0;
	if (warm > 0) lines.push(`D’abord, échauffe-toi ${spokenSeconds(warm * 60)}.`);
	const work = spokenSeconds(d.work_seconds ?? 0);
	const then = warm > 0 ? 'Puis ' : '';
	lines.push(
		d.rest_seconds > 0
			? `${then}${d.sets} fois : ${work} d’effort, puis ${spokenSeconds(d.rest_seconds)} de récupération.`
			: `${then}${d.sets} fois : ${work} d’effort.`
	);
	if (cool > 0) lines.push(`Pour finir, retour au calme ${spokenSeconds(cool * 60)}.`);
	lines.push('L’intensité : celle indiquée par ton kiné.');
	return lines;
}
