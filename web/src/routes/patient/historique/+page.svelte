<!--
	Historique patient : calendrier du mois (✓ les jours de séance) et liste des séances.
-->
<script lang="ts">
	import {
		AID_LABELS,
		ASSESSMENT_TESTS,
		formatAssessmentValue,
		formatDay,
		seriesByTest
	} from '#lib/assessments.ts';
	import { formatEffortDuration } from '#lib/effort.ts';
	import { formatEndMeasures } from '#lib/breathing.ts';
	import { formatDateTime, parsePbDate } from '#lib/dates.ts';
	import { FEELING_LABELS } from '#lib/labels.ts';
	import { localDay, monthGrid } from '#lib/session-flow.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const WEEKDAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
	const WEEKDAYS_FULL = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
	const monthName = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });

	const today = new Date();
	let year = $state(today.getFullYear());
	let month = $state(today.getMonth());

	/** Nombre de séances par jour local « AAAA-MM-JJ ». */
	const perDay = $derived.by(() => {
		const map = new Map<string, number>();
		for (const s of data.sessions) {
			const d = parsePbDate(s.performed_at);
			if (d) map.set(localDay(d), (map.get(localDay(d)) ?? 0) + 1);
		}
		return map;
	});
	const weeks = $derived(monthGrid(year, month));
	const title = $derived(monthName.format(new Date(year, month, 1)));
	const monthCount = $derived(
		weeks.flat().reduce((n, c) => n + (c.key ? (perDay.get(c.key) ?? 0) : 0), 0)
	);
	const todayKey = localDay(today);
	const isCurrentMonth = $derived(year === today.getFullYear() && month === today.getMonth());

	function shift(delta: -1 | 1) {
		const d = new Date(year, month + delta, 1);
		year = d.getFullYear();
		month = d.getMonth();
	}
</script>

<svelte:head><title>Historique — KinéSuivi</title></svelte:head>

<div class="stack">
	<h1>Mes séances</h1>

	<section class="card stack calendar" aria-labelledby="cal-title">
		<div class="cal-head">
			<button
				class="btn btn-secondary"
				type="button"
				onclick={() => shift(-1)}
				aria-label="Mois précédent"
			>
				←
			</button>
			<h2 id="cal-title">{title}</h2>
			<button
				class="btn btn-secondary"
				type="button"
				onclick={() => shift(1)}
				disabled={isCurrentMonth}
				aria-label="Mois suivant"
			>
				→
			</button>
		</div>
		<p class="muted">
			{monthCount === 0
				? 'Aucune séance ce mois-ci.'
				: `${monthCount} séance${monthCount > 1 ? 's' : ''} ce mois-ci.`}
		</p>

		<table class="cal">
			<thead>
				<tr>
					{#each WEEKDAYS as d, i (d)}<th scope="col">
							<abbr title={WEEKDAYS_FULL[i]}>
								<span>{d.slice(0, 1)}</span><span class="rest">{d.slice(1)}</span>
							</abbr>
						</th>{/each}
				</tr>
			</thead>
			<tbody>
				{#each weeks as week, w (w)}
					<tr>
						{#each week as cell, c (c)}
							{@const n = cell.key ? (perDay.get(cell.key) ?? 0) : 0}
							<td
								class:done={n > 0}
								class:today={cell.key === todayKey}
								aria-label={cell.day
									? `${cell.day}${n > 0 ? ` : ${n} séance${n > 1 ? 's' : ''} faite${n > 1 ? 's' : ''}` : ''}`
									: undefined}
							>
								{#if cell.day}
									<span class="num" aria-hidden="true">{cell.day}</span>
									{#if n > 0}<span class="mark" aria-hidden="true">✓{n > 1 ? n : ''}</span>{/if}
								{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
		<p class="muted small"><span aria-hidden="true">✓</span> = séance faite ce jour-là.</p>
	</section>

	{#if data.assessments.length > 0}
		<!-- Mesures de suivi saisies par le kiné (A8) : valeurs seules, pas de jugement. -->
		<section class="stack" aria-labelledby="tests-title">
			<h2 id="tests-title">Mes tests avec mon kiné</h2>
			{#each seriesByTest(data.assessments) as s (s.test)}
				<div class="card">
					<h3>{ASSESSMENT_TESTS[s.test].label}</h3>
					<p class="muted">{ASSESSMENT_TESTS[s.test].patientHint}</p>
					<ul class="tests">
						{#each [...s.points].reverse() as a (a.id)}
							<li>
								{formatDay(a.day)} : <strong>{formatAssessmentValue(a.test, a.value)}</strong>
								{#if a.aid === 'canne' || a.aid === 'deux_cannes' || a.aid === 'deambulateur'}
									<span class="muted">({AID_LABELS[a.aid].toLowerCase()})</span>
								{/if}
							</li>
						{/each}
					</ul>
				</div>
			{/each}
			<p class="muted small">Ton kiné t’expliquera tes résultats.</p>
		</section>
	{/if}

	<section class="stack" aria-labelledby="list-title">
		<h2 id="list-title">Dernières séances</h2>
		{#if data.sessions.length === 0}
			<p class="empty">Pas encore de séance. Lance-toi depuis l’accueil !</p>
		{:else}
			<ul class="list">
				{#each data.sessions.slice(0, 30) as s (s.id)}
					<li class="card">
						<strong>{formatDateTime(s.performed_at)}</strong>
						<span>
							Douleur {s.pain_before}/10 avant, {s.pain_after}/10 après{s.feeling
								? ` · ${FEELING_LABELS[s.feeling]}`
								: ''}
						</span>
						{#if formatEffortDuration(s) !== '—'}
							<span>Effort {formatEffortDuration(s)}</span>
						{/if}
						{#if formatEndMeasures(s, 'Pouls')}
							<span>{formatEndMeasures(s, 'Pouls')}</span>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>

<style>
	h3 {
		margin: 0;
		font-size: 1.15rem;
	}

	.tests {
		margin: 0.25rem 0 0;
		padding-left: 1.2rem;
	}

	h1 {
		font-size: 1.5rem;
	}

	.cal-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.5rem;
	}

	/* Flèches compactes (zone tactile 48 px gardée) : de la place pour le mois en entier. */
	.cal-head .btn {
		min-width: var(--tap-min);
		padding-inline: 0.5rem;
	}

	.cal-head h2 {
		margin: 0;
		text-align: center;
		/* Entre les deux flèches : plafonné pour tenir en grande police. */
		font-size: min(var(--font-size-title), 7vw);
		text-transform: capitalize;
	}

	.cal {
		table-layout: fixed;
		/* 7 colonnes sur un téléphone : plafond pour que « 20 21 22 » ne se touchent pas en
		   grande police (5vw ≈ 20 px, au-dessus des 18 px normaux : sans effet par défaut). */
		font-size: min(1em, 5vw);
	}

	.cal th,
	.cal td {
		text-align: center;
		padding: 0.25rem 0;
		border: 0;
	}

	.cal abbr {
		text-decoration: none;
	}

	/*
	 * Très grande police : « Lun Mar Mer… » ne tient plus dans 7 colonnes → initiale seule
	 * (L M M J V S D). Requête de CONTENEUR en em : elle suit la taille réelle du texte
	 * (réglage du navigateur ou du téléphone), contrairement à une requête média.
	 * 16em ≈ 290 px à la taille normale : jamais atteint sur un téléphone.
	 */
	.calendar {
		container-type: inline-size;
	}

	@container (max-width: 16em) {
		.cal .rest {
			display: none;
		}
	}

	.cal td {
		height: 3rem;
		vertical-align: middle;
		border-radius: 8px;
	}

	.cal td .num {
		display: block;
		font-weight: 600;
	}

	.cal td.done {
		background: var(--color-ok-soft);
		box-shadow: inset 0 0 0 2px var(--color-ok);
	}

	.mark {
		display: block;
		font-weight: 800;
		color: var(--color-ok);
		font-size: 0.95rem;
	}

	.cal td.today .num {
		text-decoration: underline;
		text-decoration-thickness: 3px;
	}

	.list {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}

	.list li {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
</style>
