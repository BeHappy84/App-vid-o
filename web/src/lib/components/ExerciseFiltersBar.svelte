<!-- Barre de filtres de la bibliothèque (recherche, zone, type, matériel, niveau, statut). -->
<script lang="ts">
	import { EMPTY_FILTERS, type ExerciseFilters } from '#lib/exercise-filter.ts';
	import {
		BODY_AREA_LABELS,
		EQUIPMENT_LABELS,
		EXERCISE_STATUS_LABELS,
		EXERCISE_TYPE_LABELS,
		toOptions
	} from '#lib/labels.ts';

	let {
		filters = $bindable(),
		idPrefix = 'f',
		showStatus = true
	}: { filters: ExerciseFilters; idPrefix?: string; showStatus?: boolean } = $props();

	const active = $derived(JSON.stringify(filters) !== JSON.stringify(EMPTY_FILTERS));
</script>

<div class="filters" role="search">
	<div class="search">
		<label for="{idPrefix}-text">Rechercher</label>
		<input
			id="{idPrefix}-text"
			type="search"
			placeholder="Titre ou muscle…"
			bind:value={filters.text}
		/>
	</div>
	<div>
		<label for="{idPrefix}-area">Zone</label>
		<select id="{idPrefix}-area" bind:value={filters.area}>
			<option value="">Toutes</option>
			{#each toOptions(BODY_AREA_LABELS) as o (o.value)}<option value={o.value}>
					{o.label}
				</option>{/each}
		</select>
	</div>
	<div>
		<label for="{idPrefix}-type">Type</label>
		<select id="{idPrefix}-type" bind:value={filters.type}>
			<option value="">Tous</option>
			{#each toOptions(EXERCISE_TYPE_LABELS) as o (o.value)}<option value={o.value}>
					{o.label}
				</option>{/each}
		</select>
	</div>
	<div>
		<label for="{idPrefix}-equipment">Matériel</label>
		<select id="{idPrefix}-equipment" bind:value={filters.equipment}>
			<option value="">Tous</option>
			{#each toOptions(EQUIPMENT_LABELS) as o (o.value)}<option value={o.value}>
					{o.label}
				</option>{/each}
		</select>
	</div>
	<div>
		<label for="{idPrefix}-level">Niveau</label>
		<select id="{idPrefix}-level" bind:value={filters.level}>
			<option value={0}>Tous</option>
			<option value={1}>1</option>
			<option value={2}>2</option>
			<option value={3}>3</option>
		</select>
	</div>
	{#if showStatus}
		<div>
			<label for="{idPrefix}-status">Statut</label>
			<select id="{idPrefix}-status" bind:value={filters.status}>
				<option value="">Tous</option>
				{#each toOptions(EXERCISE_STATUS_LABELS) as o (o.value)}<option value={o.value}>
						{o.label}
					</option>{/each}
			</select>
		</div>
	{/if}
	{#if active}
		<button
			class="btn btn-secondary btn-small reset"
			type="button"
			onclick={() => (filters = { ...EMPTY_FILTERS })}
		>
			Effacer les filtres
		</button>
	{/if}
</div>

<style>
	.filters {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 9rem), 1fr));
		gap: 0.75rem;
		align-items: end;
	}

	.search {
		grid-column: span 2;
	}

	.reset {
		justify-self: start;
	}

	label {
		font-size: 0.9rem;
	}
</style>
