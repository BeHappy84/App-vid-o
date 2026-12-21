/** Aides pour les exercices d'un programme (affichage du dosage, réordonnancement). */
import { formatIntervals, isIntervalItem } from './intervals.ts';
import type { ProgramItem } from './types.ts';

type Dosage = Pick<ProgramItem, 'sets' | 'reps' | 'hold_seconds' | 'rest_seconds'> &
	Partial<Pick<ProgramItem, 'work_seconds' | 'warmup_minutes' | 'cooldown_minutes'>>;

/** « 3 × 10 répétitions », « 2 × 20 s de maintien », « 3 × 10 rép. (maintien 5 s) ». */
export function formatDosage(item: Dosage): string {
	// Fractionné (idée 8) : « 6 × (3 min actif / 2 min récup) · échauffement 5 min ».
	if (isIntervalItem(item)) return formatIntervals(item);
	const sets = `${item.sets} série${item.sets > 1 ? 's' : ''}`;
	if (item.reps > 0 && item.hold_seconds > 0) {
		return `${sets} × ${item.reps} rép. (maintien ${item.hold_seconds} s)`;
	}
	if (item.reps > 0) return `${sets} × ${item.reps} répétition${item.reps > 1 ? 's' : ''}`;
	if (item.hold_seconds > 0) return `${sets} × ${item.hold_seconds} s de maintien`;
	return sets;
}

/**
 * « 3 séries », « 1 série », « 6 intervalles » (D16) : ce que le patient a fait, avec le mot
 * qui va avec l'exercice (un fractionné se compte en intervalles actifs terminés).
 */
export function formatSetsDone(
	count: number,
	item: Partial<Pick<ProgramItem, 'work_seconds'>> | null | undefined
): string {
	const word = isIntervalItem(item ?? {}) ? 'intervalle' : 'série';
	return `${count} ${word}${count > 1 ? 's' : ''}`;
}

export function formatRest(seconds: number): string {
	if (seconds <= 0) return 'pas de repos';
	if (seconds < 60) return `repos ${seconds} s`;
	const min = Math.floor(seconds / 60);
	const s = seconds % 60;
	return s ? `repos ${min} min ${s} s` : `repos ${min} min`;
}

/** Déplace l'élément d'index `from` d'une position vers le haut (-1) ou le bas (+1). */
export function moveItem<T>(list: readonly T[], from: number, delta: -1 | 1): T[] {
	const to = from + delta;
	if (from < 0 || from >= list.length || to < 0 || to >= list.length) return [...list];
	const copy = [...list];
	[copy[from], copy[to]] = [copy[to], copy[from]];
	return copy;
}

/** Dosage et repos, sans répéter la récupération d'un fractionné (déjà dans son dosage). */
export function formatPrescription(item: Dosage): string {
	return isIntervalItem(item)
		? formatIntervals(item)
		: `${formatDosage(item)} · ${formatRest(item.rest_seconds)}`;
}
