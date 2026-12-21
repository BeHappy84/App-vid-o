import { error } from '@sveltejs/kit';
import { newRecordId } from '#lib/ids.ts';
import { pb } from '#lib/pocketbase.ts';
import { draftFromProgram } from '#lib/program-copy.ts';
import { draftFromTemplate, type TemplateDraft } from '#lib/program-templates.ts';
import { loadStages } from '#lib/stages-api.ts';
import type { Exercise, Patient, Program, ProgramItem, ProgramTemplate } from '#lib/types.ts';
import type { PageLoad } from './$types';

// /kine/programs/new?patient=<id>[&modele=<id> | &copie=<id de programme>]
// `modele` : programme modèle CHOISI par le kiné dans la bibliothèque des modèles ; `copie` :
// programme d'un de SES patients qu'il a choisi de copier (idée 5). Les deux remplissent
// seulement le brouillon (rien n'est enregistré avant « Enregistrer »).
export const load: PageLoad = async ({ url }) => {
	const patientId = url.searchParams.get('patient');
	if (!patientId) error(400, 'Patient non précisé.');
	const templateId = url.searchParams.get('modele');
	const copyId = templateId ? null : url.searchParams.get('copie');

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
	const newKey = () => `new-${newRecordId()}`;
	let draft: TemplateDraft | null = template
		? draftFromTemplate(template, exercises, newKey)
		: null;
	if (copyId) {
		// Les règles d'accès ne laissent lire que les programmes des patients de ce kiné.
		const [source, items, stages] = await Promise.all([
			pb
				.collection('programs')
				.getOne<Program & { expand?: { patient?: Patient } }>(copyId, { expand: 'patient' }),
			pb.collection('program_items').getFullList<ProgramItem>({
				filter: pb.filter('program = {:p}', { p: copyId }),
				sort: 'order',
				expand: 'exercise'
			}),
			loadStages(copyId)
		]);
		const from = source.expand?.patient;
		draft = draftFromProgram(
			{
				program: source,
				patientName: from ? `${from.first_name} ${from.last_name}` : '',
				items,
				stages
			},
			newKey
		);
	}
	return {
		patient,
		exercises,
		otherActiveProgram: active[0] ?? null,
		template: draft
	};
};
