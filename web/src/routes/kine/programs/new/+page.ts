import { error } from '@sveltejs/kit';
import { pb } from '#lib/pocketbase.ts';
import type { Exercise, Patient, Program } from '#lib/types.ts';
import type { PageLoad } from './$types';

// /kine/programs/new?patient=<id>
export const load: PageLoad = async ({ url }) => {
	const patientId = url.searchParams.get('patient');
	if (!patientId) error(400, 'Patient non précisé.');

	const [patient, exercises, active] = await Promise.all([
		pb.collection('patients').getOne<Patient>(patientId),
		pb.collection('exercises').getFullList<Exercise>({ sort: 'title' }),
		pb.collection('programs').getFullList<Program>({
			filter: pb.filter('patient = {:id} && active = true', { id: patientId })
		})
	]);
	return { patient, exercises, otherActiveProgram: active[0] ?? null };
};
