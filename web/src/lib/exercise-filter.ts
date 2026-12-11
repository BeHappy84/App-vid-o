/** Filtres de la bibliothèque d'exercices (page Bibliothèque et éditeur de programme). */
import type { BodyArea, Equipment, Exercise, ExerciseStatus, ExerciseType } from './types.ts';

export interface ExerciseFilters {
	text: string;
	area: BodyArea | '';
	type: ExerciseType | '';
	equipment: Equipment | '';
	level: number | 0; // 0 = tous
	status: ExerciseStatus | '';
}

export const EMPTY_FILTERS: ExerciseFilters = {
	text: '',
	area: '',
	type: '',
	equipment: '',
	level: 0,
	status: ''
};

const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export function filterExercises<T extends Exercise>(list: readonly T[], f: ExerciseFilters): T[] {
	const words = normalize(f.text).split(/\s+/).filter(Boolean);
	return list.filter(
		(ex) =>
			(!f.area || ex.body_areas.includes(f.area)) &&
			(!f.type || ex.type === f.type) &&
			(!f.equipment || ex.equipment.includes(f.equipment)) &&
			(!f.level || ex.level === f.level) &&
			(!f.status || ex.status === f.status) &&
			words.every((w) => normalize(`${ex.title} ${ex.slug} ${ex.muscles ?? ''}`).includes(w))
	);
}
