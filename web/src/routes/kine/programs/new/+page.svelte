<script lang="ts">
	import ProgramEditor from '#lib/components/ProgramEditor.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>Nouveau programme — KinéSuivi</title></svelte:head>

<ProgramEditor
	patient={data.patient}
	program={null}
	originalItems={[]}
	exercises={data.exercises}
	otherActiveProgram={data.otherActiveProgram}
	kineId={data.user.id}
/>
