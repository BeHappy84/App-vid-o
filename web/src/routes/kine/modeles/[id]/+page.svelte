<!--
	Aperçu d'un programme modèle (kiné). « Utiliser ce modèle » ouvre le BROUILLON d'un nouveau
	programme pour le patient que le kiné choisit ; rien n'est enregistré à ce stade.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { untrack } from 'svelte';
	import Badge from '#lib/components/Badge.svelte';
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
	// Patient venu de sa fiche (lien « Partir d'un modèle »), sinon choisi ici par le kiné.
	let patientId = $state(untrack(() => data.patientId));

	function openSource(event: MouseEvent, url: string) {
		event.preventDefault();
		platform.openExternal(url);
	}

	function use(event: SubmitEvent) {
		event.preventDefault();
		if (!patientId) return;
		void goto(`/kine/programs/new?patient=${patientId}&modele=${t.id}`);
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
	<Badge tone={t.status === 'valide' ? 'ok' : 'warn'}>
		{#if t.status === 'valide'}<span aria-hidden="true">✓</span> Validé{:else}À valider par Nathan{/if}
	</Badge>
</div>

<div class="layout">
	<div class="stack">
		<section class="card stack">
			<h2>Pour qui</h2>
			<p><strong>{t.condition}</strong></p>
			<p>{t.summary}</p>
			<dl>
				<dt>Catégorie</dt>
				<dd>{CATEGORY_LABELS[t.category]}</dd>
				<dt>Objectif proposé</dt>
				<dd>{t.goal || '—'}</dd>
				<dt>Fréquence</dt>
				<dd>{t.sessions_per_week} séances par semaine</dd>
				{#if t.duration_weeks}<dt>Durée indicative</dt>
					<dd>{t.duration_weeks} semaines</dd>{/if}
			</dl>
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

		<section class="card stack red-flags" aria-labelledby="flags-title">
			<h2 id="flags-title"><span aria-hidden="true">⚠️</span> Drapeaux rouges et précautions</h2>
			<p class="pre">{t.red_flags || '—'}</p>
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
			<form class="stack" onsubmit={use}>
				<div>
					<label for="patient">Patient</label>
					<select id="patient" bind:value={patientId} required>
						<option value="" disabled>— choisir —</option>
						{#each data.patients as p (p.id)}
							<option value={p.id}>{p.last_name} {p.first_name}</option>
						{/each}
					</select>
				</div>
				<button class="btn" type="submit" disabled={!patientId}>Ouvrir le brouillon</button>
			</form>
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

	.use {
		position: sticky;
		top: 1rem;
	}

	.red-flags {
		border-left: var(--accent-bar) solid var(--color-danger);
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

	dd {
		margin: 0;
	}
</style>
