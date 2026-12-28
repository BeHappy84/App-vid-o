import { pb } from '#lib/pocketbase.ts';
import type { Exercise, ProgramTemplate } from '#lib/types.ts';
import type { PageLoad } from './$types';

// Rubrique « Étirements et souplesse » (D17) : routines d'étirement (modèles de la catégorie
// « souplesse ») et fiches d'étirement et de mobilité rangées par zone. Deux lectures en
// parallèle ; rien ne dépend d'un patient.
export const load: PageLoad = async () => {
	const [routines, exercises] = await Promise.all([
		pb.collection('program_templates').getFullList<ProgramTemplate>({
			filter: 'category = "souplesse"',
			sort: 'title',
			fields: 'id,slug,title,condition,category,summary,sessions_per_week,items,status'
		}),
		pb.collection('exercises').getFullList<Exercise>({
			filter: 'type = "etirement" || type = "mobilite"',
			sort: 'title',
			fields:
				'id,collectionId,collectionName,slug,title,type,body_areas,level,equipment,status,thumbnail,animation'
		})
	]);
	return { routines, exercises };
};
