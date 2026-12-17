<script lang="ts">
	import { goto } from '$app/navigation';
	import ExerciseForm from '#lib/components/ExerciseForm.svelte';
	import { runInTransaction } from '#lib/batch.ts';
	import { dosageSaveOp } from '#lib/exercise-dosage.ts';
	import { newRecordId } from '#lib/ids.ts';
	import type { SaveOp } from '#lib/program-draft.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	/**
	 * L'exercice et son repère de dosage sont créés dans la même transaction : l'identifiant
	 * de l'exercice est donc choisi ici, avant l'envoi.
	 */
	async function create(fields: Record<string, unknown>, dosageReference: string) {
		const id = newRecordId();
		const ops: SaveOp[] = [
			{ kind: 'create', collection: 'exercises', data: { ...fields, id, author: data.user.id } }
		];
		const dosageOp = dosageSaveOp(id, null, dosageReference);
		if (dosageOp) ops.push(dosageOp);
		await runInTransaction(ops);
		await goto(`/kine/library/${id}`);
	}
</script>

<svelte:head><title>Nouvel exercice — KinéSuivi</title></svelte:head>

<div class="page-header"><h1>Nouvel exercice</h1></div>
<ExerciseForm
	allExercises={data.allExercises}
	submitLabel="Créer l'exercice"
	onsubmit={create}
	cancelHref="/kine/library"
/>
