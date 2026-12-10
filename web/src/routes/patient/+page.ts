import { loadPatientContext, loadSessions } from '#lib/patient-data.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, depends }) => {
	depends('app:patient-home');
	const { user } = await parent();
	const context = await loadPatientContext(user.id);
	const sessions = context.patient ? await loadSessions(context.patient.id) : [];
	return { ...context, sessions };
};
