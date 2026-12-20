import { pb } from '#lib/pocketbase.ts';
import type { Exercise, Patient, ProgramTemplate } from '#lib/types.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ params, url }) => {
	const [template, exercises, patients] = await Promise.all([
		pb.collection('program_templates').getOne<ProgramTemplate>(params.id),
		pb.collection('exercises').getFullList<Exercise>({ fields: 'id,slug,title,status' }),
		// Les patients du kiné connecté (règle d'accès) : il choisit lui-même à qui l'ouvrir.
		pb.collection('patients').getFullList<Patient>({
			sort: 'last_name,first_name',
			// Identifiant de connexion du patient : on le cherche aussi (recherche du 20/12).
			expand: 'user',
			fields: 'id,first_name,last_name,reason,expand.user.username'
		})
	]);
	return { template, exercises, patients, patientId: url.searchParams.get('patient') ?? '' };
};
