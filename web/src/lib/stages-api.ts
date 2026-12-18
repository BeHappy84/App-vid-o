/** Accès base des paliers de progression (B7) ; la logique est dans stages.ts (testée). */
import { pb } from './pocketbase.ts';
import { applyStageWrites, dosageOf, type StageDraft } from './stages.ts';
import type { Dosage, ItemStage } from './types.ts';

export const STAGES = 'item_stages';

/** Paliers des exercices d'un programme (kiné du programme seulement, règles d'accès). */
export function loadStages(programId: string): Promise<ItemStage[]> {
	return pb.collection(STAGES).getFullList<ItemStage>({
		filter: pb.filter('item.program = {:p}', { p: programId }),
		sort: 'due_day,created'
	});
}

/** Paliers prêts de tous les patients du kiné (programmes actifs), pour le tableau de bord. */
export function loadDueStages(today: string): Promise<ItemStage[]> {
	return pb.collection(STAGES).getFullList<ItemStage>({
		filter: pb.filter('applied_at = "" && due_day <= {:today} && item.program.active = true', {
			today
		}),
		sort: 'due_day',
		expand: 'item.exercise,item.program.patient'
	});
}

export function saveStage(id: string | null, draft: StageDraft): Promise<ItemStage> {
	const data = { ...dosageOf(draft), due_day: draft.due_day, note: draft.note.trim() };
	return id
		? pb.collection(STAGES).update<ItemStage>(id, data)
		: pb.collection(STAGES).create<ItemStage>({ ...data, item: draft.item });
}

export function deleteStage(id: string): Promise<boolean> {
	return pb.collection(STAGES).delete(id);
}

/**
 * Le kiné applique un palier : dosage de l'exercice ET palier marqué, en une seule
 * transaction (jamais l'un sans l'autre).
 */
export async function applyStage(currentItem: Dosage, stage: ItemStage): Promise<void> {
	const writes = applyStageWrites(currentItem, stage, new Date());
	const batch = pb.createBatch();
	batch.collection('program_items').update(writes.item.id, writes.item.data);
	batch.collection(STAGES).update(writes.stage.id, writes.stage.data);
	await batch.send();
}
