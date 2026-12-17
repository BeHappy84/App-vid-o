import { redirect } from '@sveltejs/kit';
import { loadPatientContext, loadSessionItems, loadSessions } from '#lib/patient-data.ts';
import { sessionItems } from '#lib/session-flow.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent }) => {
	const { user } = await parent();
	const context = await loadPatientContext(user.id);
	if (!context.patient || !context.program || sessionItems(context.items).length === 0) {
		redirect(307, '/patient');
	}
	const [sessions, doneItems] = await Promise.all([
		loadSessions(context.patient.id),
		loadSessionItems(context.patient.id)
	]);
	return {
		patient: context.patient,
		program: context.program,
		items: context.items,
		sessions,
		sessionItems: doneItems
	};
};
