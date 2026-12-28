import { pb } from '#lib/pocketbase.ts';
import type { ProgramTemplate } from '#lib/types.ts';
import type { PageLoad } from './$types';

// Bibliothèque des programmes modèles (kinés seulement). `?patient=<id>` : le kiné vient de la
// fiche d'un patient ; on garde ce choix pour le bouton « Utiliser ce modèle ». Aucun tri ni
// filtre selon le patient : l'app ne propose pas de modèle à partir d'un diagnostic.
export const load: PageLoad = async ({ url }) => ({
	templates: await pb.collection('program_templates').getFullList<ProgramTemplate>({
		// Routines d'étirement (catégorie « souplesse ») : rubrique « Étirements » à part (D17).
		filter: 'category != "souplesse"',
		sort: 'category,title',
		fields: 'id,slug,title,condition,category,summary,sessions_per_week,duration_weeks,items,status'
	}),
	patientId: url.searchParams.get('patient')
});
