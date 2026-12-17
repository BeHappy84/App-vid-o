/** Lecture du repère de dosage d'un exercice (kinés seulement, voir exercise-dosage.ts). */
import { ClientResponseError } from 'pocketbase';
import { DOSAGE_COLLECTION } from './exercise-dosage.ts';
import { pb } from './pocketbase.ts';
import type { ExerciseDosage } from './types.ts';

/** Le repère de l'exercice, ou `null` s'il n'en a pas encore. */
export async function fetchExerciseDosage(exerciseId: string): Promise<ExerciseDosage | null> {
	try {
		return await pb
			.collection(DOSAGE_COLLECTION)
			.getFirstListItem<ExerciseDosage>(pb.filter('exercise = {:id}', { id: exerciseId }));
	} catch (err) {
		if (err instanceof ClientResponseError && err.status === 404) return null;
		throw err;
	}
}
