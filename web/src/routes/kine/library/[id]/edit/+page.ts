import { fetchExerciseDosage } from '#lib/exercise-dosage-api.ts';
import { pb } from '#lib/pocketbase.ts';
import type { Exercise } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const [exercise, dosage, allExercises] = await Promise.all([
		pb.collection('exercises').getOne<Exercise>(params.id),
		fetchExerciseDosage(params.id),
		pb.collection('exercises').getFullList<Exercise>({ sort: 'title', fields: 'id,title' })
	]);
	return { exercise, dosage, allExercises };
};
