import { redirect } from '@sveltejs/kit';
import { loadPatientContext, loadSessionItems, loadSessions } from '#lib/patient-data.ts';
import { sessionItems } from '#lib/session-flow.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent }) => {
	const { user } = await parent();
	// Les trois lectures partent ensemble (A5) : un seul aller-retour réseau.
	const [context, sessions, doneItems] = await Promise.all([
		loadPatientContext(user.id),
		loadSessions(user.id),
		loadSessionItems(user.id)
	]);
	if (!context.patient || !context.program || sessionItems(context.items).length === 0) {
		redirect(307, '/patient');
	}
	return {
		patient: context.patient,
		program: context.program,
		items: context.items,
		sessions,
		sessionItems: doneItems
	};
};
