<script lang="ts">
	import { goto } from '$app/navigation';
	import PatientForm, { type PatientInput } from '#lib/components/PatientForm.svelte';
	import { pb } from '#lib/pocketbase.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const back = $derived(`/kine/patients/${data.patient.id}`);

	async function save(input: PatientInput) {
		await pb.collection('patients').update(data.patient.id, input);
		await goto(back);
	}
</script>

<svelte:head><title>Modifier le patient — KinéSuivi</title></svelte:head>

<div class="page-header">
	<h1>Modifier {data.patient.first_name} {data.patient.last_name}</h1>
</div>
<PatientForm initial={data.patient} submitLabel="Enregistrer" onsubmit={save} cancelHref={back} />
