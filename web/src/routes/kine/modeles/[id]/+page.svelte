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
	import { isRoutine, templateMinutes } from '#lib/stretch-routines.ts';
	import { parseSources } from '#lib/sources.ts';
	import { dosageSummary } from '#lib/stages.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const t = $derived(data.template);
	const titles = $derived(new Map(data.exercises.map((e) => [e.slug, e])));
	const sources = $derived(parseSources(t.sources));
	const fw = $derived(t.for_whom ?? null);
	// Routine d'étirement (D17) : même fiche, plus « Rendre disponible à un patient ».
	const routine = $derived(isRoutine(t));
	function openSource(event: MouseEvent, url: string) {
		event.preventDefault();
		platform.openExternal(url);
	}
</script>

<svelte:head><title>{t.title} — {routine ? 'routine' : 'modèle'} — KinéSuivi</title></svelte:head>

<p class="small">
	{#if routine}
		<a href="/kine/etirements">← Étirements et souplesse</a>
	{:else}
		<a href="/kine/modeles{data.patientId ? `?patient=${data.patientId}` : ''}">
			← Programmes modèles
		</a>
	{/if}
</p>

<div class="page-header">
	<h1>{t.title}</h1>
	<!-- Sur téléphone, le choix du patient est en bas de la page : raccourci vers lui. -->
	<a class="btn btn-secondary jump" href="#use-title">
		{routine ? 'Rendre disponible à un patient' : 'Utiliser pour un patient'}
	</a>
	<Badge tone={t.status === 'valide' ? 'ok' : 'warn'}>
		{#if t.status === 'valide'}<span aria-hidden="true">✓</span> Validé{:else}À valider par Nathan{/if}
	</Badge>
</div>

<div class="layout">
	<div class="stack">
		<section class="card stack" aria-labelledby="for-whom-title">
			<h2 id="for-whom-title">Pour qui</h2>
			<p class="condition">{t.condition}</p>
			<p class="summary">{t.summary}</p>
			<!-- Description du modèle tel qu'il a été écrit, jamais une suggestion pour un patient :
			     c'est le kiné qui choisit (règle 3). -->
			<!-- En bref : trois repères lisibles d'un coup d'œil (demande de Nathan, 21/12). -->
			<ul class="facts" aria-label="En bref">
				<li>
					<span class="fact-label">Fréquence</span>
					<span class="fact-value">{t.sessions_per_week}</span>
					<span class="fact-unit">séances par semaine</span>
				</li>
				{#if t.duration_weeks}
					<li>
						<span class="fact-label">Durée indicative</span>
						<span class="fact-value">{t.duration_weeks}</span>
						<span class="fact-unit">semaines</span>
					</li>
				{/if}
				{#if routine}
					<li>
						<span class="fact-label">Durée d'une routine</span>
						<span class="fact-value">{templateMinutes(t)}</span>
						<span class="fact-unit">minutes environ</span>
					</li>
				{/if}
				<li>
					<span class="fact-label">Catégorie</span>
					<span class="fact-text">{CATEGORY_LABELS[t.category]}</span>
				</li>
			</ul>
			<table class="details">
				<caption class="sr-only">Détails du modèle</caption>
				<tbody>
					{#if fw}
						<tr>
							<th scope="row">Profil visé</th>
							<td>{fw.profile}</td>
						</tr>
						<tr>
							<th scope="row">Stade ou phase</th>
							<td>{fw.phase}</td>
						</tr>
					{/if}
					<tr>
						<th scope="row">Objectif proposé</th>
						<td>{t.goal || '—'}</td>
					</tr>
				</tbody>
			</table>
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
		{#if routine}
			<h2 id="use-title">Rendre disponible à un patient</h2>
			<p class="small">
				Le patient verra cette routine dans son espace (« Mes étirements ») et pourra la suivre
				quand il veut. Tu choisis le patient, tu peux ajouter un mot, puis tu confirmes sur sa fiche
				: rien n'est ouvert avant.
			</p>
			{#if data.patients.length === 0}
				<p class="muted">Tu n'as pas encore de patient.</p>
			{:else}
				<PatientPicker
					patients={data.patients}
					selectedId={data.patientId}
					actionLabel="Choisir"
					hrefFor={(p) => `/kine/patients/${p.id}?routine=${t.id}#routines-title`}
				/>
			{/if}
			<h2 class="also">Ou l'ajouter dans un programme</h2>
		{:else}
			<h2 id="use-title">Utiliser ce modèle</h2>
		{/if}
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

	/* « Pour qui » : trois niveaux de texte bien distincts (titre de section, public visé,
	   résumé), des repères chiffrés en tuiles, puis un tableau à intitulés en gras
	   (demande de Nathan, 21/12). */
	.condition {
		margin-top: 0.75rem;
		font-size: 1.25rem;
		font-weight: 700;
		line-height: 1.35;
	}

	.summary {
		margin-top: 0.6rem;
		color: var(--color-text-muted);
	}

	.facts {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
		gap: 0.75rem;
		margin-top: 1.5rem;
	}

	.facts li {
		display: flex;
		flex-direction: column;
		gap: 0.15rem;
		padding: 0.75rem 1rem;
		border: 1px solid var(--color-border);
		border-left: var(--accent-bar) solid var(--color-primary);
		border-radius: var(--radius);
		background: var(--color-surface-alt);
	}

	.fact-label {
		font-size: 0.85rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.04em;
		color: var(--color-text-muted);
	}

	.fact-value {
		font-family: var(--font-display);
		font-stretch: var(--font-display-stretch);
		font-size: 2rem;
		font-weight: 800;
		line-height: 1.1;
	}

	.fact-unit {
		font-size: 0.95rem;
	}

	.fact-text {
		font-size: 1.15rem;
		font-weight: 700;
	}

	.details {
		width: 100%;
		margin-top: 1.5rem;
		border-collapse: collapse;
	}

	/* Annule les styles des tableaux de données d'app.css (rayures, intitulés atténués). */
	.details tr {
		background: none;
		border-top: 1px solid var(--color-border);
	}

	.details tr:last-child {
		border-bottom: 1px solid var(--color-border);
	}

	.details th,
	.details td {
		padding: 0.75rem 0;
		border: 0;
		background: none;
		text-align: left;
		vertical-align: top;
		font-size: 1.05rem;
	}

	.details th {
		width: 11rem;
		padding-right: 1rem;
		color: var(--color-text);
		font-weight: 700;
	}

	/* Téléphone étroit : intitulé au-dessus de la valeur plutôt qu'une colonne écrasée. */
	@media (max-width: 30rem) {
		.details tr,
		.details th,
		.details td {
			display: block;
			width: auto;
		}

		.details th {
			padding-bottom: 0.2rem;
		}

		.details td {
			padding-top: 0;
		}
	}

	h3 {
		margin-top: 1.75rem;
	}

	.also {
		margin-top: 1rem;
		padding-top: 1rem;
		border-top: 1px solid var(--color-border);
		font-size: 1.1rem;
	}
</style>
