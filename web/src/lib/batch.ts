/** Exécute une liste d'opérations (voir program-draft.ts) en une seule transaction PocketBase. */
import { pb } from './pocketbase.ts';
import type { SaveOp } from './program-draft.ts';

export async function runInTransaction(ops: SaveOp[]): Promise<void> {
	if (ops.length === 0) return;
	const batch = pb.createBatch();
	for (const op of ops) {
		const collection = batch.collection(op.collection);
		if (op.kind === 'create') collection.create(op.data);
		else if (op.kind === 'update') collection.update(op.id, op.data);
		else collection.delete(op.id);
	}
	await batch.send();
}
