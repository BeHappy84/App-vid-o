<script lang="ts">
	import { startView, VIEW_LABELS } from '#lib/viewer/views.ts';
	import { describeMovement } from '#lib/movement-description.ts';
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
	import { platform } from '#lib/platform.ts';
	import { pb } from '#lib/pocketbase.ts';
	import { parseSources } from '#lib/sources.ts';
	import { htmlToParagraphs } from '#lib/rich-text.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const ex = $derived(data.exercise);
	const instructions = $derived(htmlToParagraphs(ex.instructions));
	const animationUrl = $derived(ex.animation ? pb.files.getURL(ex, ex.animation) : null);
	const sources = $derived(parseSources(ex.sources));

	/** Ouvre une source hors de l'app (navigateur du téléphone en natif). */
	function openSource(event: MouseEvent, url: string) {
		event.preventDefault();
		platform.openExternal(url);
	}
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
			<Viewer3D
				clipUrl={animationUrl}
				label={ex.title}
				showDiagnostics
				initialView={startView(ex.default_view)}
				description={describeMovement({ exercise: ex, animated: animationUrl !== null })}
			/>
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
			{#if ex.muscles}
				<h3>Muscles principalement sollicités</h3>
				<p class="pre">{ex.muscles}</p>
			{/if}
		</section>

		<section class="card">
			<h2>Repères de la littérature</h2>
			<p class="notice notice-info small">
				<span aria-hidden="true">ℹ️</span> Information pour toi, kiné : ces repères ne sont jamais appliqués
				automatiquement ni montrés au patient. Tu fixes la dose dans le programme.
			</p>
			<p class="pre">{data.dosage?.dosage_reference || 'Non renseigné.'}</p>
			<h3>Sources</h3>
			{#if sources.length}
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
			{:else}
				<p class="muted">Aucune source renseignée.</p>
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
				<dt>Vue de départ</dt>
				<dd>{VIEW_LABELS[startView(ex.default_view)]}{ex.default_view ? '' : ' (par défaut)'}</dd>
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
		grid-template-columns: minmax(0, 2fr) minmax(min(100%, 16rem), 1fr);
		gap: 1.5rem;
		align-items: start;
	}

	@media (max-width: 900px) {
		.layout {
			grid-template-columns: minmax(0, 1fr);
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

	.sources {
		padding-left: 1.25rem;
		margin: 0.25rem 0;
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

	dt {
		color: var(--color-text-muted);
	}

	dd {
		margin: 0;
	}
</style>
