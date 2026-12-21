<!--
	Fiche programme à remettre au patient (papier ou PDF) : ses exercices, le dosage prescrit
	et les consignes, plus un tableau pour cocher ses séances. Tutoiement, comme dans l'app.
-->
<script lang="ts">
	import ExerciseThumb from '#lib/components/ExerciseThumb.svelte';
	import PrintBar from '#lib/components/PrintBar.svelte';
	import { formatDate, formatDay } from '#lib/dates.ts';
	import { SIDE_LABELS } from '#lib/labels.ts';
	import { formatDosage, formatRest } from '#lib/program-items.ts';
	import { isIntervalItem } from '#lib/intervals.ts';
	import { htmlToParagraphs } from '#lib/rich-text.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const active = $derived(data.items.filter((i) => i.status === 'actif'));
	const paused = $derived(data.items.filter((i) => i.status === 'en_pause'));
	const WEEKS = 4;
	const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
</script>

<svelte:head>
	<title>Fiche programme — {data.patient.first_name} {data.patient.last_name}</title>
</svelte:head>

<PrintBar back={`/kine/patients/${data.patient.id}`} />

<article class="sheet stack">
	<header>
		<h1>Mon programme d’exercices</h1>
		<p class="big">
			<strong>{data.patient.first_name} {data.patient.last_name}</strong> — {data.program.title}
		</p>
		{#if data.program.goal}<p>Objectif : {data.program.goal}</p>{/if}
		<p>
			À partir du {formatDay(data.program.start_date)}{data.program.end_date
				? ` jusqu’au ${formatDay(data.program.end_date)}`
				: ''} · <strong>{data.program.sessions_per_week} séance(s) par semaine</strong>
		</p>
		<p class="safety">
			<strong>
				Si une douleur atteint {data.program.pain_threshold}/10 ou plus pendant un exercice :
				arrête-le et contacte ton kiné.
			</strong>
		</p>
		{#if data.program.safety_note}
			<p class="safety"><strong>Consigne de ton kiné :</strong> {data.program.safety_note}</p>
		{/if}
	</header>

	{#each active as item, n (item.id)}
		{@const ex = item.expand?.exercise}
		<section class="exercise card">
			<div class="title">
				{#if ex?.thumbnail}<ExerciseThumb exercise={ex} size={96} lazy={false} />{/if}
				<h2>{n + 1}. {ex?.title ?? 'Exercice'}</h2>
			</div>
			<p class="dosage">
				<strong>{formatDosage(item)}</strong>{#if !isIntervalItem(item)}
					· {formatRest(item.rest_seconds)} entre les séries{/if}
				{#if item.side !== 'sans_objet'}· {SIDE_LABELS[item.side]}{/if}
				{#if item.load}· charge : {item.load}{/if}
			</p>
			{#if item.custom_instructions}
				<p class="kine"><strong>Consigne de ton kiné :</strong> {item.custom_instructions}</p>
			{/if}
			{#if ex}
				{#if ex.start_position}<p><strong>Position de départ :</strong> {ex.start_position}</p>{/if}
				{#if ex.instructions}
					<div>
						<strong>Déroulé :</strong>
						{#each htmlToParagraphs(ex.instructions) as p, i (i)}<p>{p}</p>{/each}
					</div>
				{/if}
				{#if ex.breathing}<p><strong>Respiration :</strong> {ex.breathing}</p>{/if}
				{#if ex.precautions}<p><strong>Précautions :</strong> {ex.precautions}</p>{/if}
			{/if}
		</section>
	{/each}

	{#if paused.length > 0}
		<section class="card">
			<h2>En pause</h2>
			<ul>
				{#each paused as item (item.id)}
					<li>{item.expand?.exercise?.title ?? 'Exercice'} — ne le fais pas pour l’instant.</li>
				{/each}
			</ul>
		</section>
	{/if}

	<section class="card track">
		<h2>Coche tes séances</h2>
		<div class="table-wrap">
			<table>
				<thead>
					<tr>
						<th scope="col">Semaine</th>
						{#each DAYS as d (d)}<th scope="col">{d}</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each Array.from({ length: WEEKS }, (_, w) => w + 1) as w (w)}
						<tr>
							<th scope="row">{w}</th>
							{#each DAYS as d (d)}<td><span class="box" aria-hidden="true"></span></td>{/each}
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<footer class="muted small">
		Fiche imprimée le {formatDate(new Date())} depuis KinéSuivi. Prototype : données fictives. Ton programme
		peut changer : suis toujours la dernière version donnée par ton kiné.
	</footer>
</article>

<style>
	.sheet {
		max-width: 48rem;
	}

	h1 {
		margin: 0 0 0.5rem;
	}

	.big {
		font-size: 1.2rem;
	}

	header p {
		margin: 0.25rem 0;
	}

	.safety {
		margin-top: 0.75rem !important;
		padding: 0.5rem 0.75rem;
		border: 2px solid var(--color-danger);
		border-radius: 8px;
	}

	.title {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-bottom: 0.4rem;
	}

	.exercise h2 {
		margin: 0;
		font-size: 1.2rem;
	}

	.exercise p {
		margin: 0.3rem 0;
	}

	.dosage {
		font-size: 1.05rem;
	}

	.kine {
		padding: 0.4rem 0.6rem;
		border-left: 4px solid var(--color-primary);
		background: var(--color-primary-soft);
	}

	.track table {
		width: 100%;
		text-align: center;
	}

	.track th,
	.track td {
		text-align: center;
		border: 1px solid var(--color-border);
	}

	.box {
		display: inline-block;
		width: 1.2rem;
		height: 1.2rem;
		border: 2px solid var(--color-text-muted);
		border-radius: 3px;
	}

	@media print {
		.exercise {
			break-inside: avoid;
		}
	}
</style>
