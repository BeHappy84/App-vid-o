import { loadSessions } from '#lib/patient-data.ts';
import { pb } from '#lib/pocketbase.ts';
import type { Assessment } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent }) => {
	const { user } = await parent();
	// Lectures en parallèle, filtrées par le compte connecté (A5).
	const [sessions, assessments] = await Promise.all([
		loadSessions(user.id),
		// Mesures de suivi saisies par le kiné (A8) : lecture seule pour le patient.
		pb.collection('assessments').getFullList<Assessment>({
			filter: pb.filter('patient.user = {:u}', { u: user.id }),
			sort: 'day'
		})
	]);
	return { sessions, assessments };
};
