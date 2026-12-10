/**
 * Données de l'espace patient. Les règles d'accès du serveur garantissent déjà qu'un patient
 * ne lit que SES données ; on filtre quand même explicitement pour des requêtes claires.
 */
import { pb } from './pocketbase.ts';
import type { Patient, Program, ProgramItem, Session, SessionItem } from './types.ts';

export interface PatientContext {
	patient: Patient | null;
	program: Program | null;
	/** Exercices du programme actif (sans les « arrêtés »), dans l'ordre, avec leur fiche. */
	items: ProgramItem[];
}

export async function loadPatientContext(userId: string): Promise<PatientContext> {
	const [patient] = await pb
		.collection('patients')
		.getFullList<Patient>({ filter: pb.filter('user = {:id}', { id: userId }) });
	if (!patient) return { patient: null, program: null, items: [] };

	const [program] = await pb.collection('programs').getFullList<Program>({
		filter: pb.filter('patient = {:p} && active = true', { p: patient.id })
	});
	if (!program) return { patient, program: null, items: [] };

	const items = await pb.collection('program_items').getFullList<ProgramItem>({
		filter: pb.filter('program = {:p} && status != "arrete"', { p: program.id }),
		sort: 'order',
		expand: 'exercise'
	});
	return { patient, program, items };
}

export function loadSessions(patientId: string): Promise<Session[]> {
	return pb.collection('sessions').getFullList<Session>({
		filter: pb.filter('patient = {:p}', { p: patientId }),
		sort: '-performed_at'
	});
}

export function loadSessionItems(patientId: string): Promise<SessionItem[]> {
	return pb.collection('session_items').getFullList<SessionItem>({
		filter: pb.filter('session.patient = {:p}', { p: patientId })
	});
}
