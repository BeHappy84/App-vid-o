<script lang="ts">
	import ProgramEditor from '#lib/components/ProgramEditor.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{data.program.title} — KinéSuivi</title></svelte:head>

<!-- {#key} : repart d'un brouillon neuf si on navigue d'un programme à un autre. -->
{#key data.program.id}
	<ProgramEditor
		patient={data.patient}
		program={data.program}
		originalItems={data.items}
		exercises={data.exercises}
		otherActiveProgram={data.otherActiveProgram}
		kineId={data.user.id}
	/>
{/key}
