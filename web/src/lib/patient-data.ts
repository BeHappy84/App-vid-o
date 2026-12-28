/**
 * Données de l'espace patient. Les règles d'accès du serveur garantissent déjà qu'un patient
 * ne lit que SES données ; on filtre quand même explicitement pour des requêtes claires.
 */
import { pb } from './pocketbase.ts';
import type {
	Patient,
	PatientRoutine,
	Program,
	ProgramItem,
	Session,
	SessionItem
} from './types.ts';

export interface PatientContext {
	patient: Patient | null;
	program: Program | null;
	/** Exercices du programme actif (sans les « arrêtés »), dans l'ordre, avec leur fiche. */
	items: ProgramItem[];
}

/** Programme actif lu avec sa fiche patient (`expand`), pour tout avoir en une requête. */
type ProgramWithPatient = Program & { expand?: { patient?: Patient } };

/**
 * Assemble le contexte à partir des deux lectures faites en parallèle (logique pure, testée) :
 * le premier programme actif, sa fiche patient, et SEULEMENT les exercices de ce programme
 * (si deux programmes étaient actifs par erreur, on ne mélange pas leurs exercices).
 */
export function pickContext(
	programs: readonly ProgramWithPatient[],
	items: readonly ProgramItem[]
): PatientContext | null {
	const program = programs[0];
	const patient = program?.expand?.patient;
	if (!program || !patient) return null;
	const { expand: _expand, ...plain } = program;
	return {
		patient,
		program: plain as Program,
		items: items.filter((i) => i.program === program.id)
	};
}

/**
 * Patient, programme actif et exercices, en UN aller-retour réseau (tâche A5) : les deux
 * requêtes partent ensemble, filtrées par l'utilisateur connecté (`patient.user`) au lieu
 * d'attendre l'identifiant du patient puis celui du programme. Sur un réseau lent (≈ 0,5 s
 * par aller-retour), c'est une seconde de gagnée à chaque ouverture de l'accueil ou de la
 * séance. Sans programme actif (cas rare), une lecture de plus pour la fiche patient.
 */
export async function loadPatientContext(userId: string): Promise<PatientContext> {
	const [programs, items] = await Promise.all([
		pb.collection('programs').getFullList<ProgramWithPatient>({
			filter: pb.filter('patient.user = {:u} && active = true', { u: userId }),
			expand: 'patient'
		}),
		pb.collection('program_items').getFullList<ProgramItem>({
			filter: pb.filter(
				'program.patient.user = {:u} && program.active = true && status != "arrete"',
				{ u: userId }
			),
			sort: 'order',
			expand: 'exercise'
		})
	]);
	const context = pickContext(programs, items);
	if (context) return context;
	const patient = await loadOwnPatient(userId);
	return { patient, program: null, items: [] };
}

/** Fiche patient de l'utilisateur connecté (null si le kiné ne l'a pas encore créée). */
export async function loadOwnPatient(userId: string): Promise<Patient | null> {
	const [patient] = await pb
		.collection('patients')
		.getFullList<Patient>({ filter: pb.filter('user = {:u}', { u: userId }) });
	return patient ?? null;
}

/** Séances du patient connecté, la plus récente d'abord (sans attendre sa fiche : A5). */
export function loadSessions(userId: string): Promise<Session[]> {
	return pb.collection('sessions').getFullList<Session>({
		filter: pb.filter('patient.user = {:u}', { u: userId }),
		sort: '-performed_at'
	});
}

/** Exercices notés des séances du patient connecté. */
export function loadSessionItems(userId: string): Promise<SessionItem[]> {
	return pb.collection('session_items').getFullList<SessionItem>({
		filter: pb.filter('session.patient.user = {:u}', { u: userId })
	});
}

/**
 * Routines d'étirement que le kiné a rendues disponibles au patient connecté (D17), sans le
 * contenu des fiches (la page de la routine le charge). Le serveur ne renvoie que les siennes.
 */
export function loadOwnRoutines(userId: string): Promise<PatientRoutine[]> {
	return pb.collection('patient_routines').getFullList<PatientRoutine>({
		filter: pb.filter('patient.user = {:u}', { u: userId }),
		sort: 'created',
		fields: 'id,title,note,items'
	});
}
