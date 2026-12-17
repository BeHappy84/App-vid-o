<script lang="ts">
	import { goto } from '$app/navigation';
	import ExerciseForm from '#lib/components/ExerciseForm.svelte';
	import { runInTransaction } from '#lib/batch.ts';
	import { dosageSaveOp } from '#lib/exercise-dosage.ts';
	import type { SaveOp } from '#lib/program-draft.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const back = $derived(`/kine/library/${data.exercise.id}`);

	/** L'exercice et son repère de dosage sont enregistrés ensemble (tout ou rien). */
	async function save(fields: Record<string, unknown>, dosageReference: string) {
		const id = data.exercise.id;
		const ops: SaveOp[] = [{ kind: 'update', collection: 'exercises', id, data: fields }];
		const dosageOp = dosageSaveOp(id, data.dosage, dosageReference);
		if (dosageOp) ops.push(dosageOp);
		await runInTransaction(ops);
		await goto(back);
	}
</script>

<svelte:head><title>Modifier l'exercice — KinéSuivi</title></svelte:head>

<div class="page-header"><h1>Modifier « {data.exercise.title} »</h1></div>
<ExerciseForm
	exercise={data.exercise}
	dosageReference={data.dosage?.dosage_reference ?? ''}
	allExercises={data.allExercises}
	submitLabel="Enregistrer"
	onsubmit={save}
	cancelHref={back}
/>
