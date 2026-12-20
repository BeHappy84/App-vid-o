<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import ExerciseFiltersBar from '#lib/components/ExerciseFiltersBar.svelte';
	import ExerciseThumb from '#lib/components/ExerciseThumb.svelte';
	import { EMPTY_FILTERS, filterExercises } from '#lib/exercise-filter.ts';
	import {
		BODY_AREA_LABELS,
		EQUIPMENT_LABELS,
		EXERCISE_STATUS_LABELS,
		EXERCISE_TYPE_LABELS
	} from '#lib/labels.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let filters = $state({ ...EMPTY_FILTERS });
	const shown = $derived(filterExercises(data.exercises, filters));
</script>

<svelte:head><title>Bibliothèque — KinéSuivi</title></svelte:head>

<div class="page-header">
	<h1>Bibliothèque d'exercices</h1>
	<div class="row">
		<a class="btn btn-secondary" href="/kine/library/test-3d">Tester le lecteur 3D</a>
		<a class="btn" href="/kine/library/new">+ Nouvel exercice</a>
	</div>
</div>

<section class="card">
	<ExerciseFiltersBar bind:filters />
</section>

<p class="muted" aria-live="polite">{shown.length} exercice(s) sur {data.exercises.length}</p>

{#if shown.length === 0}
	<p class="empty">Aucun exercice ne correspond aux filtres.</p>
{:else}
	<ul class="grid">
		{#each shown as ex (ex.id)}
			<li class="card">
				<a class="title-link" href="/kine/library/{ex.id}">
					<ExerciseThumb exercise={ex} size={72} />
					<span>
						<strong>{ex.title}</strong>
						<span class="muted small d-block">
							{EXERCISE_TYPE_LABELS[ex.type]} · niveau {ex.level}
						</span>
					</span>
				</a>
				<p class="small">
					{ex.body_areas.map((a) => BODY_AREA_LABELS[a]).join(', ')}
					{#if ex.equipment.length}
						<br /><span class="muted">
							Matériel : {ex.equipment.map((e) => EQUIPMENT_LABELS[e]).join(', ')}
						</span>
					{/if}
				</p>
				<p class="row">
					<Badge
						tone={ex.status === 'valide' ? 'ok' : ex.status === 'a_valider' ? 'warn' : 'neutral'}
					>
						{#if ex.status === 'valide'}<span aria-hidden="true">✓</span>{/if}
						{EXERCISE_STATUS_LABELS[ex.status]}
					</Badge>
					{#if ex.animation}<Badge tone="info">Animation 3D</Badge>{/if}
				</p>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
		gap: 1rem;
		list-style: none;
		margin: 1rem 0 0;
		padding: 0;
	}

	.grid li {
		padding: 1rem;
	}

	.title-link {
		display: flex;
		gap: 0.75rem;
		align-items: center;
		color: inherit;
		text-decoration: none;
	}

	.title-link:hover strong {
		text-decoration: underline;
	}

	.d-block {
		display: block;
	}

	section {
		margin-bottom: 1rem;
	}
</style>
