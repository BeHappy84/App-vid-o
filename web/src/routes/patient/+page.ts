import { loadPatientContext, loadSessionItems, loadSessions } from '#lib/patient-data.ts';
import type { Session, SessionItem } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, depends }) => {
	depends('app:patient-home');
	const { user } = await parent();
	const context = await loadPatientContext(user.id);
	let sessions: Session[] = [];
	// Douleur des exercices : sert aux récompenses (une séance douloureuse ne casse rien).
	let sessionItems: SessionItem[] = [];
	if (context.patient) {
		[sessions, sessionItems] = await Promise.all([
			loadSessions(context.patient.id),
			loadSessionItems(context.patient.id)
		]);
	}
	return { ...context, sessions, sessionItems };
};
