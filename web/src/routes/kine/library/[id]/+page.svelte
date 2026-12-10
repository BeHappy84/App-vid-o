<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import ExerciseThumb from '#lib/components/ExerciseThumb.svelte';
	import Viewer3D from '#lib/components/Viewer3D.svelte';
	import {
		BODY_AREA_LABELS,
		EQUIPMENT_LABELS,
		EXERCISE_STATUS_LABELS,
		EXERCISE_TYPE_LABELS,
		LEVEL_LABELS
	} from '#lib/labels.ts';
	import { pb } from '#lib/pocketbase.ts';
	import { htmlToParagraphs } from '#lib/rich-text.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const ex = $derived(data.exercise);
	const instructions = $derived(htmlToParagraphs(ex.instructions));
	const animationUrl = $derived(ex.animation ? pb.files.getURL(ex, ex.animation) : null);
</script>

<svelte:head><title>{ex.title} — KinéSuivi</title></svelte:head>

<p class="small"><a href="/kine/library">← Bibliothèque</a></p>

<div class="page-header">
	<ExerciseThumb exercise={ex} size={64} />
	<h1>{ex.title}</h1>
	<a class="btn btn-small" href="/kine/library/{ex.id}/edit">Modifier</a>
</div>

<p class="row">
	<Badge tone={ex.status === 'valide' ? 'ok' : ex.status === 'a_valider' ? 'warn' : 'neutral'}>
		{EXERCISE_STATUS_LABELS[ex.status]}
	</Badge>
	{#if ex.status === 'valide' && ex.validated_by}
		<span class="muted small">Validé par {ex.validated_by}</span>
	{/if}
	<span class="muted small">Identifiant : <code>{ex.slug}</code></span>
</p>

{#if ex.status !== 'valide'}
	<p class="notice notice-warn">
		<span aria-hidden="true">⚠️</span> Contenu pas encore validé par un kiné diplômé. Les patients ne
		le voient que s'il fait partie de leur programme.
	</p>
{/if}

<div class="layout">
	<div class="stack">
		<section class="card stack">
			<h2>Animation 3D</h2>
			<Viewer3D clipUrl={animationUrl} label={ex.title} showDiagnostics />
			{#if animationUrl}
				<p class="small"><a href={animationUrl} download>Télécharger le fichier .glb</a></p>
			{:else}
				<p class="muted small">
					Aucun fichier envoyé. Fichier attendu : <code>{ex.slug}.glb</code> (voir le guide docs/PIPELINE_3D.md).
				</p>
			{/if}
		</section>

		<section class="card">
			<h2>Déroulé</h2>
			{#if ex.start_position}
				<h3>Position de départ</h3>
				<p class="pre">{ex.start_position}</p>
			{/if}
			<h3>Mouvement</h3>
			{#each instructions as paragraph, i (i)}<p class="pre">{paragraph}</p>{:else}<p class="muted">
					Non renseigné.
				</p>{/each}
			{#if ex.breathing}
				<h3>Respiration</h3>
				<p class="pre">{ex.breathing}</p>
			{/if}
		</section>

		<section class="card">
			<h2>Sécurité</h2>
			<h3>Erreurs fréquentes</h3>
			<p class="pre">{ex.common_errors || '—'}</p>
			<h3>Précautions et contre-indications</h3>
			<p class="pre">{ex.precautions || '—'}</p>
		</section>
	</div>

	<aside class="stack">
		<section class="card">
			<h2>Caractéristiques</h2>
			<dl>
				<dt>Type</dt>
				<dd>{EXERCISE_TYPE_LABELS[ex.type]}</dd>
				<dt>Niveau</dt>
				<dd>{LEVEL_LABELS[ex.level] ?? ex.level}</dd>
				<dt>Zones</dt>
				<dd>{ex.body_areas.map((a) => BODY_AREA_LABELS[a]).join(', ')}</dd>
				<dt>Matériel</dt>
				<dd>
					{ex.equipment.length ? ex.equipment.map((e) => EQUIPMENT_LABELS[e]).join(', ') : '—'}
				</dd>
				<dt>Plus facile</dt>
				<dd>
					{#if ex.expand?.easier}<a href="/kine/library/{ex.easier}">
							{ex.expand.easier.title}
						</a>{:else}—{/if}
				</dd>
				<dt>Plus difficile</dt>
				<dd>
					{#if ex.expand?.harder}<a href="/kine/library/{ex.harder}">
							{ex.expand.harder.title}
						</a>{:else}—{/if}
				</dd>
			</dl>
		</section>
	</aside>
</div>

<style>
	.layout {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(16rem, 1fr);
		gap: 1.5rem;
		align-items: start;
	}

	@media (max-width: 900px) {
		.layout {
			grid-template-columns: 1fr;
		}
	}

	h2 {
		margin: 0 0 0.5rem;
	}

	h3 {
		font-size: 1rem;
		margin: 1rem 0 0.25rem;
	}

	.pre {
		white-space: pre-wrap;
		margin: 0.25rem 0;
	}

	dl {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.4rem 1rem;
		margin: 0;
	}

	dt {
		color: var(--color-text-muted);
	}

	dd {
		margin: 0;
	}
</style>
