<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import { CATEGORY_LABELS, filterTemplates } from '#lib/program-templates.ts';
	import { TEMPLATE_CATEGORIES, type TemplateCategory } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let query = $state('');
	let category = $state<TemplateCategory | ''>('');
	const shown = $derived(filterTemplates(data.templates, query, category));
	const suffix = $derived(data.patientId ? `?patient=${data.patientId}` : '');
</script>

<svelte:head><title>Programmes modèles — KinéSuivi</title></svelte:head>

<div class="page-header">
	<h1>Programmes modèles</h1>
</div>

<p class="notice notice-info">
	<span aria-hidden="true">ℹ️</span> Des bases de programme écrites à partir de recommandations
	citées. Tu choisis un modèle, tu l'ouvres pour un patient, tu l'adaptes, puis tu enregistres :
	l'app ne choisit jamais un modèle à ta place. Contenu <strong>à valider</strong> (relecture de
	Nathan). Les routines d'étirement par zone sont dans la rubrique
	<a href="/kine/etirements">Étirements</a>.
</p>

<section class="card filters" aria-label="Recherche">
	<div>
		<label for="q">Rechercher</label>
		<input id="q" type="search" placeholder="ex. genou, lombalgie" bind:value={query} />
	</div>
	<div>
		<label for="cat">Catégorie</label>
		<select id="cat" bind:value={category}>
			<option value="">Toutes</option>
			{#each TEMPLATE_CATEGORIES.filter((c) => c !== 'souplesse') as c (c)}
				<option value={c}>{CATEGORY_LABELS[c]}</option>
			{/each}
		</select>
	</div>
</section>

<p class="muted" aria-live="polite">{shown.length} modèle(s) sur {data.templates.length}</p>

{#if shown.length === 0}
	<p class="empty">Aucun modèle ne correspond à la recherche.</p>
{:else}
	<ul class="grid">
		{#each shown as t (t.id)}
			<li class="card stack">
				<a class="title-link" href="/kine/modeles/{t.id}{suffix}"><strong>{t.title}</strong></a>
				<p class="small">{t.condition}</p>
				<p class="muted small">
					{CATEGORY_LABELS[t.category]} · {t.items.length} exercices · {t.sessions_per_week} séances par
					semaine{t.duration_weeks ? ` · ${t.duration_weeks} semaines` : ''}
				</p>
				<p class="row">
					<Badge tone={t.status === 'valide' ? 'ok' : 'warn'}>
						{#if t.status === 'valide'}<span aria-hidden="true">✓</span> Validé{:else}À valider{/if}
					</Badge>
				</p>
			</li>
		{/each}
	</ul>
{/if}

<style>
	.filters {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		gap: 1rem;
		margin: 1rem 0;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
		gap: 1rem;
		list-style: none;
		margin: 1rem 0 0;
		padding: 0;
	}

	.grid li {
		padding: 1rem;
	}

	.grid p {
		margin: 0;
	}

	.title-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
	}
</style>
