import { pb } from '#lib/pocketbase.ts';
import type { Exercise, Patient, Program, ProgramItem } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const program = await pb.collection('programs').getOne<Program>(params.id);
	const [patient, items, exercises, active] = await Promise.all([
		pb.collection('patients').getOne<Patient>(program.patient),
		pb.collection('program_items').getFullList<ProgramItem>({
			filter: pb.filter('program = {:id}', { id: program.id }),
			sort: 'order',
			expand: 'exercise'
		}),
		pb.collection('exercises').getFullList<Exercise>({ sort: 'title' }),
		pb.collection('programs').getFullList<Program>({
			filter: pb.filter('patient = {:p} && active = true && id != {:id}', {
				p: program.patient,
				id: program.id
			})
		})
	]);
	return { program, patient, items, exercises, otherActiveProgram: active[0] ?? null };
};
