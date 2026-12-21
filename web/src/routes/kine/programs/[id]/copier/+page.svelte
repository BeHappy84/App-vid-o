<script lang="ts">
	// Copier un programme vers un autre patient (idée 5, 21/12/2026) : choix du patient, puis
	// brouillon INACTIF à adapter ; rien n'est enregistré ni envoyé avant « Enregistrer ».
	import PatientPicker from '#lib/components/PatientPicker.svelte';
	import { NOT_COPIED } from '#lib/program-copy.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const program = $derived(data.program);
	const source = $derived(program.expand?.patient);
	const sourceName = $derived(source ? `${source.first_name} ${source.last_name}` : '');
	const copied = $derived(data.items.filter((i) => i.status !== 'arrete'));
	const sided = $derived(copied.filter((i) => i.side === 'gauche' || i.side === 'droite').length);
</script>

<svelte:head><title>Copier « {program.title} » — KinéSuivi</title></svelte:head>

<p class="small">
	<a href={source ? `/kine/patients/${source.id}` : '/kine'}>← {sourceName || 'Tableau de bord'}</a>
</p>
<h1>Copier le programme vers un autre patient</h1>

<div class="layout">
	<section class="card stack" aria-labelledby="source-title">
		<h2 id="source-title">« {program.title} »</h2>
		{#if sourceName}<p class="muted">Programme de {sourceName}.</p>{/if}
		{#if copied.length === 0}
			<p class="empty">Aucun exercice à copier.</p>
		{:else}
			<ol class="small">
				{#each copied as item (item.id)}
					<li>{item.expand?.exercise?.title ?? 'Exercice supprimé (non copié)'}</li>
				{/each}
			</ol>
		{/if}
		<p class="small">
			La copie s'ouvre dans un <strong>brouillon inactif</strong> : tu l'adaptes, puis tu enregistres.
			Rien n'est créé, ni envoyé au patient, avant. Le programme d'origine n'est pas modifié.
		</p>
		<p class="small">
			<strong>Non copiés</strong> (réglés pour {sourceName || "l'autre patient"}) : {NOT_COPIED}.
		</p>
		{#if sided > 0}
			<p class="small">
				<span aria-hidden="true">↔</span>
				{sided === 1 ? 'Un exercice est' : `${sided} exercices sont`} d'un seul côté : le côté sera à
				rechoisir pour le nouveau patient.
			</p>
		{/if}
	</section>

	<aside class="card stack" aria-labelledby="target-title">
		<h2 id="target-title">Pour quel patient ?</h2>
		<PatientPicker
			patients={data.patients}
			actionLabel="Ouvrir le brouillon"
			hrefFor={(p) => `/kine/programs/new?patient=${p.id}&copie=${program.id}`}
		/>
	</aside>
</div>

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(min(100%, 16rem), 22rem);
		gap: 1rem;
		align-items: start;
		margin-top: 1rem;
	}

	@media (max-width: 60rem) {
		.layout {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	h2 {
		margin: 0;
	}

	ol {
		margin: 0;
		padding-left: 1.25rem;
	}
</style>
