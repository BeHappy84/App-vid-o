import { error } from '@sveltejs/kit';
import { newRecordId } from '#lib/ids.ts';
import { pb } from '#lib/pocketbase.ts';
import { draftFromTemplate } from '#lib/program-templates.ts';
import type { Exercise, Patient, Program, ProgramTemplate } from '#lib/types.ts';
import type { PageLoad } from './$types';

// /kine/programs/new?patient=<id>[&modele=<id>]
// `modele` : programme modèle CHOISI par le kiné dans la bibliothèque des modèles ; il remplit
// seulement le brouillon (rien n'est enregistré avant « Enregistrer »).
export const load: PageLoad = async ({ url }) => {
	const patientId = url.searchParams.get('patient');
	if (!patientId) error(400, 'Patient non précisé.');
	const templateId = url.searchParams.get('modele');

	const [patient, exercises, active, template] = await Promise.all([
		pb.collection('patients').getOne<Patient>(patientId),
		pb.collection('exercises').getFullList<Exercise>({ sort: 'title' }),
		pb.collection('programs').getFullList<Program>({
			filter: pb.filter('patient = {:id} && active = true', { id: patientId })
		}),
		templateId
			? pb.collection('program_templates').getOne<ProgramTemplate>(templateId)
			: Promise.resolve(null)
	]);
	return {
		patient,
		exercises,
		otherActiveProgram: active[0] ?? null,
		template: template ? draftFromTemplate(template, exercises, () => `new-${newRecordId()}`) : null
	};
};
