<script lang="ts">
	import { goto } from '$app/navigation';
	import ExerciseForm from '#lib/components/ExerciseForm.svelte';
	import { pb } from '#lib/pocketbase.ts';
	import type { Exercise } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	async function create(fields: Record<string, unknown>) {
		const ex = await pb
			.collection('exercises')
			.create<Exercise>({ ...fields, author: data.user.id });
		await goto(`/kine/library/${ex.id}`);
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
