import { fetchExerciseDosage } from '#lib/exercise-dosage-api.ts';
import { pb } from '#lib/pocketbase.ts';
import type { Exercise } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const [exercise, dosage] = await Promise.all([
		pb
			.collection('exercises')
			.getOne<Exercise & { expand?: { easier?: Exercise; harder?: Exercise } }>(params.id, {
				expand: 'easier,harder'
			}),
		// Collection réservée aux kinés : le patient ne peut jamais la lire.
		fetchExerciseDosage(params.id)
	]);
	return { exercise, dosage };
};
