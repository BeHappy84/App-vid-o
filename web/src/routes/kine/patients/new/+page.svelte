<script lang="ts">
	import { goto } from '$app/navigation';
	import PatientForm, { type PatientInput } from '#lib/components/PatientForm.svelte';
	import { pb } from '#lib/pocketbase.ts';
	import type { Patient } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	async function create(input: PatientInput) {
		const patient = await pb
			.collection('patients')
			.create<Patient>({ ...input, kine: data.user.id });
		await goto(`/kine/patients/${patient.id}`);
	}
</script>

<svelte:head><title>Nouveau patient — KinéSuivi</title></svelte:head>

<div class="page-header"><h1>Nouveau patient</h1></div>
<PatientForm submitLabel="Créer le patient" onsubmit={create} cancelHref="/kine" />
