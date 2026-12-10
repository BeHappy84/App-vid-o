import { loadSessions } from '#lib/patient-data.ts';
import { pb } from '#lib/pocketbase.ts';
import type { Patient } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent }) => {
	const { user } = await parent();
	const [patient] = await pb
		.collection('patients')
		.getFullList<Patient>({ filter: pb.filter('user = {:id}', { id: user.id }) });
	return { sessions: patient ? await loadSessions(patient.id) : [] };
};
