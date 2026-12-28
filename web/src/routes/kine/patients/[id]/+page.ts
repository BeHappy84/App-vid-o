import { shiftDay } from '#lib/activity.ts';
import { loadActivities } from '#lib/activity-api.ts';
import { pb } from '#lib/pocketbase.ts';
import { loadStages } from '#lib/stages-api.ts';
import { localDay, startOfWeek } from '#lib/session-flow.ts';
import type {
	Alert,
	Assessment,
	Exercise,
	Invitation,
	Patient,
	PatientNote,
	PatientRoutine,
	Program,
	ProgramItem,
	ProgramTemplate,
	Session,
	SessionItem
} from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, depends }) => {
	depends('app:patient');
	const id = params.id;
	const byPatient = pb.filter('patient = {:id}', { id });

	// Activité au quotidien : jusqu'aux 26 dernières semaines (le kiné choisit 8, 12 ou 26).
	const activitySince = shiftDay(localDay(startOfWeek(new Date())), -7 * 25);
	const [
		patient,
		programs,
		sessions,
		sessionItems,
		notes,
		invitations,
		alerts,
		activities,
		assessments,
		routines,
		routineTemplates,
		exerciseSlugs
	] = await Promise.all([
		// `user` développé : le kiné voit l'identifiant de connexion choisi par son patient.
		pb.collection('patients').getOne<Patient>(id, { expand: 'user' }),
		pb
			.collection('programs')
			.getFullList<Program>({ filter: byPatient, sort: '-active,-start_date' }),
		pb.collection('sessions').getFullList<Session>({ filter: byPatient, sort: '-performed_at' }),
		pb.collection('session_items').getFullList<SessionItem>({
			filter: pb.filter('session.patient = {:id}', { id }),
			// Titre de l'exercice pour le détail de chaque séance (y compris anciens programmes).
			expand: 'program_item.exercise'
		}),
		pb
			.collection('patient_notes')
			.getFullList<PatientNote>({ filter: byPatient, sort: '-created' }),
		pb.collection('invitations').getFullList<Invitation>({ filter: byPatient, sort: '-created' }),
		pb.collection('alerts').getFullList<Alert>({
			filter: pb.filter('patient = {:id} && read = false', { id }),
			sort: '-created'
		}),
		loadActivities(id, activitySince),
		pb.collection('assessments').getFullList<Assessment>({ filter: byPatient, sort: 'day' }),
		// Routines d'étirement (D17) : celles du patient, celles de la bibliothèque, et les fiches
		// (identifiant, slug, titre) pour copier une routine et nommer ses exercices.
		pb
			.collection('patient_routines')
			.getFullList<PatientRoutine>({ filter: byPatient, sort: 'created' }),
		pb.collection('program_templates').getFullList<ProgramTemplate>({
			filter: 'category = "souplesse"',
			sort: 'title',
			fields: 'id,title,items'
		}),
		pb.collection('exercises').getFullList<Exercise>({ fields: 'id,slug,title' })
	]);

	const activeProgram = programs.find((p) => p.active) ?? null;
	const [items, stages] = activeProgram
		? await Promise.all([
				pb.collection('program_items').getFullList<ProgramItem>({
					filter: pb.filter('program = {:p}', { p: activeProgram.id }),
					sort: 'order',
					expand: 'exercise'
				}),
				loadStages(activeProgram.id)
			])
		: [[], []];

	return {
		patient,
		programs,
		activeProgram,
		items,
		stages,
		sessions,
		sessionItems,
		notes,
		invitations,
		alerts,
		activities,
		assessments,
		routines,
		routineTemplates,
		exerciseSlugs
	};
};
