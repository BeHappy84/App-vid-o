import { shiftDay } from '#lib/activity.ts';
import {
	flushActivities,
	loadActivities,
	loadOwnActivities,
	pendingActivities
} from '#lib/activity-api.ts';
import {
	loadOwnRoutines,
	loadPatientContext,
	loadSessionItems,
	loadSessions
} from '#lib/patient-data.ts';
import { localDay, startOfWeek } from '#lib/session-flow.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ parent, depends }) => {
	depends('app:patient-home');
	const { user } = await parent();
	// Carnet d'activité depuis le lundi de la semaine dernière (« hier » un lundi compris).
	const since = shiftDay(localDay(startOfWeek(new Date())), -7);
	// Tout part en même temps (A5) : un seul aller-retour réseau au lieu de cinq à la suite.
	const contextP = loadPatientContext(user.id);
	const activitiesP =
		pendingActivities(user.id).length > 0
			? // Saisies gardées hors ligne : renvoyées avant de relire le carnet (il faut la fiche).
				contextP.then(async ({ patient }) => {
					if (!patient) return [];
					await flushActivities(user.id, patient.id).catch(() => 0);
					return loadActivities(patient.id, since);
				})
			: loadOwnActivities(user.id, since);
	const [context, sessions, sessionItems, activities, routines] = await Promise.all([
		contextP,
		loadSessions(user.id),
		// Douleur des exercices : sert aux récompenses (une séance douloureuse ne casse rien).
		loadSessionItems(user.id),
		activitiesP,
		// Routines d'étirement ouvertes par le kiné (D17) ; hors ligne : rien, sans bloquer l'accueil.
		loadOwnRoutines(user.id).catch(() => [])
	]);
	if (!context.patient)
		return { ...context, sessions: [], sessionItems: [], activities: [], routines: [] };
	return { ...context, sessions, sessionItems, activities, routines };
};
