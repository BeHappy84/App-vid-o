/**
 * Repère de dosage d'un exercice (collection `exercise_dosages`, kinés seulement) : choix de
 * l'opération à envoyer quand le kiné enregistre la fiche. Logique pure, testée par
 * exercise-dosage.test.ts ; l'envoi se fait dans la même transaction que l'exercice
 * (voir batch.ts), pour ne jamais enregistrer l'un sans l'autre.
 */
import type { SaveOp } from './program-draft.ts';
import type { ExerciseDosage } from './types.ts';

export const DOSAGE_COLLECTION = 'exercise_dosages';

/**
 * Opération à ajouter à la transaction, ou `null` s'il n'y a rien à changer.
 * - aucun repère enregistré : création seulement si le texte n'est pas vide ;
 * - repère existant : mise à jour seulement si le texte a changé (un texte vidé est
 *   enregistré vide : la fiche garde son repère « Non renseigné »).
 */
export function dosageSaveOp(
	exerciseId: string,
	existing: Pick<ExerciseDosage, 'id' | 'dosage_reference'> | null,
	text: string
): SaveOp | null {
	const value = text.trim();
	if (existing) {
		if (existing.dosage_reference === value) return null;
		return {
			kind: 'update',
			collection: DOSAGE_COLLECTION,
			id: existing.id,
			data: { dosage_reference: value }
		};
	}
	if (!value) return null;
	return {
		kind: 'create',
		collection: DOSAGE_COLLECTION,
		data: { exercise: exerciseId, dosage_reference: value }
	};
}
