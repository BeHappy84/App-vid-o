/** Aides pour les exercices d'un programme (affichage du dosage, réordonnancement). */
import type { ProgramItem } from './types.ts';

type Dosage = Pick<ProgramItem, 'sets' | 'reps' | 'hold_seconds' | 'rest_seconds'>;

/** « 3 × 10 répétitions », « 2 × 20 s de maintien », « 3 × 10 rép. (maintien 5 s) ». */
export function formatDosage(item: Dosage): string {
	const sets = `${item.sets} série${item.sets > 1 ? 's' : ''}`;
	if (item.reps > 0 && item.hold_seconds > 0) {
		return `${sets} × ${item.reps} rép. (maintien ${item.hold_seconds} s)`;
	}
	if (item.reps > 0) return `${sets} × ${item.reps} répétition${item.reps > 1 ? 's' : ''}`;
	if (item.hold_seconds > 0) return `${sets} × ${item.hold_seconds} s de maintien`;
	return sets;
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
