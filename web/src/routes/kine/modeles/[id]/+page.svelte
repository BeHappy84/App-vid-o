<!--
	Aperçu d'un programme modèle (kiné). « Utiliser ce modèle » ouvre le BROUILLON d'un nouveau
	programme pour le patient que le kiné choisit ; rien n'est enregistré à ce stade.
-->
<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import PatientPicker from '#lib/components/PatientPicker.svelte';
	import { SIDE_LABELS } from '#lib/labels.ts';
	import { platform } from '#lib/platform.ts';
	import { CATEGORY_LABELS } from '#lib/program-templates.ts';
	import { parseSources } from '#lib/sources.ts';
	import { dosageSummary } from '#lib/stages.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const t = $derived(data.template);
	const titles = $derived(new Map(data.exercises.map((e) => [e.slug, e])));
	const sources = $derived(parseSources(t.sources));
	const fw = $derived(t.for_whom ?? null);
	function openSource(event: MouseEvent, url: string) {
		event.preventDefault();
		platform.openExternal(url);
	}
</script>

<svelte:head><title>{t.title} — modèle — KinéSuivi</title></svelte:head>

<p class="small">
	<a href="/kine/modeles{data.patientId ? `?patient=${data.patientId}` : ''}">
		← Programmes modèles
	</a>
</p>

<div class="page-header">
	<h1>{t.title}</h1>
	<!-- Sur téléphone, le choix du patient est en bas de la page : raccourci vers lui. -->
	<a class="btn btn-secondary jump" href="#use-title">Utiliser pour un patient</a>
	<Badge tone={t.status === 'valide' ? 'ok' : 'warn'}>
		{#if t.status === 'valide'}<span aria-hidden="true">✓</span> Validé{:else}À valider par Nathan{/if}
	</Badge>
</div>

<div class="layout">
	<div class="stack">
		<section class="card stack" aria-labelledby="for-whom-title">
			<h2 id="for-whom-title">Pour qui</h2>
			<p><strong>{t.condition}</strong></p>
			<p>{t.summary}</p>
			<!-- Description du modèle tel qu'il a été écrit, jamais une suggestion pour un patient :
			     c'est le kiné qui choisit (règle 3). -->
			<dl>
				{#if fw}
					<dt>Profil visé</dt>
					<dd>{fw.profile}</dd>
					<dt>Stade ou phase</dt>
					<dd>{fw.phase}</dd>
				{/if}
				<dt>Catégorie</dt>
				<dd>{CATEGORY_LABELS[t.category]}</dd>
				<dt>Objectif proposé</dt>
				<dd>{t.goal || '—'}</dd>
				<dt>Fréquence</dt>
				<dd>{t.sessions_per_week} séances par semaine</dd>
				{#if t.duration_weeks}<dt>Durée indicative</dt>
					<dd>{t.duration_weeks} semaines</dd>{/if}
			</dl>
			{#if fw}
				<h3>À vérifier avant de l'utiliser</h3>
				<ul class="list">
					{#each fw.entry as e, i (i)}<li>{e}</li>{/each}
				</ul>
			{/if}
			<div class="red-flags stack">
				<h3><span aria-hidden="true">⚠️</span> Précautions et contre-indications</h3>
				<p class="pre">{t.red_flags || '—'}</p>
			</div>
			{#if fw}
				<h3>Ce que ce modèle ne couvre pas</h3>
				<ul class="list">
					{#each fw.not_covered as e, i (i)}<li>{e}</li>{/each}
				</ul>
				<p class="small muted">
					D'après les sources n° {fw.refs.join(', ')} (liste en bas de page). Contenu à valider par Nathan.
				</p>
			{/if}
		</section>

		<section class="card stack" aria-labelledby="items-title">
			<h2 id="items-title">Exercices ({t.items.length})</h2>
			<ol class="items">
				{#each t.items as it, i (i)}
					{@const ex = titles.get(it.exercise)}
					<li>
						{#if ex}
							<a href="/kine/library/{ex.id}"><strong>{ex.title}</strong></a>
						{:else}
							<strong>{it.exercise}</strong> <span class="muted">(absent de la bibliothèque)</span>
						{/if}
						<br />{dosageSummary(it)} · côté : {it.side === 'a_choisir'
							? 'à choisir pour le patient'
							: SIDE_LABELS[it.side]}
						{#if it.note}<br /><span class="muted">Consigne : {it.note}</span>{/if}
						{#if it.stages.length}
							<ul class="small">
								{#each it.stages as s (s.week)}
									<li>Palier semaine {s.week} : {dosageSummary(s)}</li>
								{/each}
							</ul>
						{/if}
					</li>
				{/each}
			</ol>
		</section>

		<section class="card stack">
			<h2>Notes pour le kiné</h2>
			<p class="pre">{t.kine_notes || '—'}</p>
			{#if t.missing}
				<h3>Ce que la bibliothèque n'a pas</h3>
				<p class="pre">{t.missing}</p>
			{/if}
		</section>

		<section class="card stack">
			<h2>Sources</h2>
			<ol class="sources">
				{#each sources as source, i (i)}
					<li>
						{source.text}
						{#if source.url}
							<a
								href={source.url}
								target="_blank"
								rel="noopener noreferrer"
								onclick={(e) => openSource(e, source.url ?? '')}
							>
								Ouvrir la source<span class="sr-only"> {i + 1} (nouvelle fenêtre)</span>
							</a>
						{/if}
					</li>
				{/each}
			</ol>
		</section>
	</div>

	<aside class="card stack use" aria-labelledby="use-title">
		<h2 id="use-title">Utiliser ce modèle</h2>
		<p class="small">
			Ouvre un nouveau programme pré-rempli pour le patient choisi. Tu l'adaptes, puis tu
			enregistres : rien n'est créé avant. Les programmes existants ne sont pas modifiés.
		</p>
		{#if data.patients.length === 0}
			<p class="muted">Tu n'as pas encore de patient.</p>
		{:else}
			<PatientPicker
				patients={data.patients}
				selectedId={data.patientId}
				actionLabel="Ouvrir le brouillon"
				hrefFor={(p) => `/kine/programs/new?patient=${p.id}&modele=${t.id}`}
			/>
		{/if}
	</aside>
</div>

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(16rem, 22rem);
		gap: 1rem;
		align-items: start;
	}

	@media (max-width: 60rem) {
		.layout {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (min-width: 60.01rem) {
		.jump {
			display: none;
		}
	}

	.use {
		position: sticky;
		top: 1rem;
	}

	.red-flags {
		border-left: var(--accent-bar) solid var(--color-danger);
		padding-left: 0.75rem;
	}

	.list {
		margin: 0;
		padding-left: 1.25rem;
		display: grid;
		gap: 0.3rem;
	}

	h2,
	h3,
	p {
		margin: 0;
	}

	.pre {
		white-space: pre-wrap;
	}

	.items {
		display: grid;
		gap: 0.75rem;
		padding-left: 1.25rem;
		margin: 0;
	}

	.sources {
		padding-left: 1.25rem;
		margin: 0;
		display: grid;
		gap: 0.5rem;
		overflow-wrap: anywhere;
	}

	dl {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.4rem 1rem;
		margin: 0;
	}

	/* Intitulés en gras : on repère d'un coup d'œil « Catégorie », « Fréquence »… (demande de Nathan, 21/12). */
	dt {
		font-weight: 700;
	}

	dd {
		margin: 0;
	}
</style>
