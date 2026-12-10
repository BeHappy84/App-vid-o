<script lang="ts">
	import { goto } from '$app/navigation';
	import ExerciseForm from '#lib/components/ExerciseForm.svelte';
	import { pb } from '#lib/pocketbase.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const back = $derived(`/kine/library/${data.exercise.id}`);

	async function save(fields: Record<string, unknown>) {
		await pb.collection('exercises').update(data.exercise.id, fields);
		await goto(back);
	}
</script>

<svelte:head><title>Modifier l'exercice — KinéSuivi</title></svelte:head>

<div class="page-header"><h1>Modifier « {data.exercise.title} »</h1></div>
<ExerciseForm
	exercise={data.exercise}
	allExercises={data.allExercises}
	submitLabel="Enregistrer"
	onsubmit={save}
	cancelHref={back}
/>
