import { shiftDay } from '#lib/activity.ts';
import { flushActivities, loadActivities } from '#lib/activity-api.ts';
import { loadPatientContext, loadSessionItems, loadSessions } from '#lib/patient-data.ts';
import { localDay, startOfWeek } from '#lib/session-flow.ts';
import type { DailyActivity, Session, SessionItem } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, depends }) => {
	depends('app:patient-home');
	const { user } = await parent();
	const context = await loadPatientContext(user.id);
	let sessions: Session[] = [];
	// Douleur des exercices : sert aux récompenses (une séance douloureuse ne casse rien).
	let sessionItems: SessionItem[] = [];
	// Carnet d'activité depuis le lundi de la semaine dernière (« hier » un lundi compris).
	let activities: DailyActivity[] = [];
	if (context.patient) {
		// Saisies d'activité gardées hors ligne : renvoyées avant de relire le carnet.
		await flushActivities(user.id, context.patient.id).catch(() => 0);
		const since = shiftDay(localDay(startOfWeek(new Date())), -7);
		[sessions, sessionItems, activities] = await Promise.all([
			loadSessions(context.patient.id),
			loadSessionItems(context.patient.id),
			loadActivities(context.patient.id, since)
		]);
	}
	return { ...context, sessions, sessionItems, activities };
};
