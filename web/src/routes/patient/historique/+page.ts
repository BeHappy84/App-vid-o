import { loadSessions } from '#lib/patient-data.ts';
import { pb } from '#lib/pocketbase.ts';
import type { Assessment, Patient } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent }) => {
	const { user } = await parent();
	const [patient] = await pb
		.collection('patients')
		.getFullList<Patient>({ filter: pb.filter('user = {:id}', { id: user.id }) });
	if (!patient) return { sessions: [], assessments: [] as Assessment[] };
	const [sessions, assessments] = await Promise.all([
		loadSessions(patient.id),
		// Mesures de suivi saisies par le kiné (A8) : lecture seule pour le patient.
		pb.collection('assessments').getFullList<Assessment>({
			filter: pb.filter('patient = {:id}', { id: patient.id }),
			sort: 'day'
		})
	]);
	return { sessions, assessments };
};
