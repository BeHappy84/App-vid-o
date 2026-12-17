import { error } from '@sveltejs/kit';
import { pb } from '#lib/pocketbase.ts';
import type {
	Alert,
	Assessment,
	Patient,
	Program,
	ProgramItem,
	Session,
	SessionItem
} from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params }) => {
	const [patient, programs] = await Promise.all([
		pb.collection('patients').getOne<Patient>(params.id),
		pb.collection('programs').getFullList<Program>({
			filter: pb.filter('patient = {:id} && active = true', { id: params.id })
		})
	]);
	const program = programs[0];
	if (!program) error(404, 'Ce patient n’a pas de programme actif.');

	const byProgram = { p: program.id };
	const [items, sessions, sessionItems, alerts, assessments] = await Promise.all([
		pb.collection('program_items').getFullList<ProgramItem>({
			filter: pb.filter('program = {:p}', byProgram),
			sort: 'order',
			expand: 'exercise'
		}),
		pb.collection('sessions').getFullList<Session>({
			filter: pb.filter('program = {:p}', byProgram),
			sort: '-performed_at'
		}),
		pb.collection('session_items').getFullList<SessionItem>({
			filter: pb.filter('session.program = {:p}', byProgram)
		}),
		// Toutes les alertes (lues ou non) depuis le début du programme.
		pb.collection('alerts').getFullList<Alert>({
			filter: pb.filter('patient = {:id} && created >= {:start}', {
				id: params.id,
				start: program.start_date || program.created
			}),
			sort: '-created'
		}),
		// Mesures de suivi (A8) : toutes, pour voir l'évolution depuis le bilan initial.
		pb.collection('assessments').getFullList<Assessment>({
			filter: pb.filter('patient = {:id}', { id: params.id }),
			sort: 'day'
		})
	]);
	return { patient, program, items, sessions, sessionItems, alerts, assessments };
};
