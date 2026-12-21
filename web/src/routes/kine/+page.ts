import { buildPatientRows } from '#lib/dashboard.ts';
import { pb } from '#lib/pocketbase.ts';
import { localDay } from '#lib/session-flow.ts';
import { loadDueStages } from '#lib/stages-api.ts';
import type { Alert, Invitation, Patient, Program, Session } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ depends }) => {
	depends('app:dashboard');
	const now = new Date();

	// Les règles d'accès limitent déjà chaque liste aux patients de ce kiné.
	const [patients, activePrograms, sessions, alerts, invitations, dueStages] = await Promise.all([
		// `user` développé : on cherche aussi par identifiant de connexion (recherche du 20/12).
		pb
			.collection('patients')
			.getFullList<Patient>({ sort: 'last_name,first_name', expand: 'user' }),
		pb.collection('programs').getFullList<Program>({ filter: 'active = true' }),
		// Dernière séance de chaque patient + séances récentes : seuls 2 champs sont utiles.
		pb.collection('sessions').getFullList<Session>({
			fields: 'id,patient,performed_at',
			sort: '-performed_at'
		}),
		pb.collection('alerts').getFullList<Alert>({
			filter: 'read = false',
			sort: '-created',
			expand: 'patient'
		}),
		pb.collection('invitations').getFullList<Invitation>({
			filter: pb.filter('used = false && expires_at > {:now}', { now })
		}),
		// Paliers de progression arrivés à leur date (B7) : un rappel, rien n'est appliqué.
		loadDueStages(localDay(now))
	]);

	return {
		alerts,
		dueStages,
		rows: buildPatientRows(
			{
				patients,
				activePrograms,
				sessions,
				unreadAlerts: alerts,
				invitations,
				dueStagePatients: dueStages.map((s) => s.expand?.item?.expand?.program?.patient ?? '')
			},
			now
		)
	};
};
