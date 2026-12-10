import { error } from '@sveltejs/kit';
import { pb } from '#lib/pocketbase.ts';
import type { Patient, Program, ProgramItem } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const [patient, programs] = await Promise.all([
		pb.collection('patients').getOne<Patient>(params.id),
		pb.collection('programs').getFullList<Program>({
			filter: pb.filter('patient = {:id} && active = true', { id: params.id })
		})
	]);
	const program = programs[0];
	if (!program) error(404, 'Ce patient n’a pas de programme actif à imprimer.');
	const items = await pb.collection('program_items').getFullList<ProgramItem>({
		filter: pb.filter('program = {:p} && status != "arrete"', { p: program.id }),
		sort: 'order',
		expand: 'exercise'
	});
	return { patient, program, items };
};
