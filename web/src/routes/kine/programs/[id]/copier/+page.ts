import { pb } from '#lib/pocketbase.ts';
import type { Patient, Program, ProgramItem } from '#lib/types.ts';
import type { PageLoad } from './$types';

// Copier un programme vers un autre patient (idée 5) : le kiné choisit le patient ; la copie
// s'ouvre ensuite dans le brouillon d'un nouveau programme (`/kine/programs/new?…&copie=…`).
export const load: PageLoad = async ({ params }) => {
	const [program, items, patients] = await Promise.all([
		// Les règles d'accès ne laissent lire que les programmes des patients de ce kiné.
		pb
			.collection('programs')
			.getOne<Program & { expand?: { patient?: Patient } }>(params.id, { expand: 'patient' }),
		pb.collection('program_items').getFullList<ProgramItem>({
			filter: pb.filter('program = {:p}', { p: params.id }),
			sort: 'order',
			expand: 'exercise',
			fields: 'id,status,side,expand.exercise.title'
		}),
		pb.collection('patients').getFullList<Patient>({
			sort: 'last_name,first_name',
			expand: 'user',
			fields: 'id,first_name,last_name,reason,expand.user.username'
		})
	]);
	return { program, items, patients };
};
