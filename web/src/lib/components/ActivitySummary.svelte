<!--
	Activité au quotidien du patient, pour le kiné (B6, historique lisible D14) : chiffres clés,
	minutes par semaine (graphique + tableau visible), jour par jour sur les 4 dernières semaines.
	Information seulement : pas de norme, pas de couleur de jugement, pas d'alerte ; le seul repère
	est l'objectif fixé par le kiné dans le programme, s'il existe.
-->
<script lang="ts">
	import {
		ACTIVITY_KINDS,
		ACTIVITY_LABELS,
		formatMinutes,
		type ActivityEntry
	} from '#lib/activity.ts';
	import {
		HISTORY_PERIODS,
		WEEKDAY_SHORT,
		activityHistory,
		availablePeriods,
		axisLabel,
		formatDiff,
		historyFigures,
		historySummary,
		type HistoryPeriod,
		type HistorySession
	} from '#lib/activity-history.ts';
	import { activityChartConfig } from '#lib/charts.ts';
	import { radioGroup } from '#lib/radio-group.ts';
	import ChartCanvas from './ChartCanvas.svelte';

	interface Props {
		entries: ActivityEntry[];
		goal: number;
		/** Séances du patient (nombre et durée notée par semaine). */
		sessions?: HistorySession[];
		/** Début du programme actif (« AAAA-MM-JJ ») : pas de semaine vide avant. */
		firstDay?: string | null;
		/** Pause décidée par le kiné (jours inclus), signalée dans le tableau. */
		pause?: { start: string; end: string } | null;
		now?: Date;
	}

	let {
		entries,
		goal,
		sessions = [],
		firstDay = null,
		pause = null,
		now = new Date()
	}: Props = $props();

	const uid = $props.id();
	// Jours à venir de la semaine en cours : laissés vides (rien à noter encore), pas « – ».
	const todayIndex = $derived((now.getDay() + 6) % 7);
	let period = $state<HistoryPeriod>(8);

	// Toutes les semaines disponibles (jusqu'à la plus longue durée), pour savoir quelles durées
	// proposer : inutile d'offrir « 26 semaines » à un programme commencé il y a 3 semaines.
	const allWeeks = $derived(
		activityHistory({
			entries,
			sessions,
			now,
			weeks: HISTORY_PERIODS.at(-1)!,
			firstDay,
			pause
		})
	);
	const periods = $derived(availablePeriods(allWeeks.length));
	const weeks = $derived(allWeeks.slice(-period));
	const figures = $derived(historyFigures(weeks));
	const recentFirst = $derived([...weeks].reverse());
	const dayGrid = $derived(recentFirst.slice(0, 4));
	const usedKinds = $derived(ACTIVITY_KINDS.filter((k) => weeks.some((w) => w.byKind[k] > 0)));
	const summary = $derived(historySummary(weeks, goal));
	const chart = $derived(
		activityChartConfig(
			weeks.map((w) => ({ label: axisLabel(w), minutes: w.minutes })),
			goal
		)
	);
	const recent = $derived([...entries].sort((a, b) => (a.day < b.day ? 1 : -1)).slice(0, 10));
	const total = (minutes: number) => (goal > 0 ? `${minutes} / ${goal}` : `${minutes}`);
</script>

{#if entries.length === 0}
	<p class="muted">
		Pas encore d’activité notée par le patient (marche, vélo…).
		{goal > 0 ? `Objectif fixé : ${goal} min par semaine.` : 'Pas d’objectif d’activité fixé.'}
	</p>
{:else}
	<dl class="figures">
		{#if figures.current}
			<div>
				<dt>Semaine en cours <span class="muted">({figures.current.label})</span></dt>
				<dd>
					<strong>{formatMinutes(figures.current.minutes)}</strong>
					<span class="muted">· {figures.current.activeDays} jour(s) sur 7</span>
				</dd>
			</div>
		{/if}
		{#if figures.previous}
			<div>
				<dt>Semaine précédente <span class="muted">({figures.previous.label})</span></dt>
				<dd>
					<strong>{formatMinutes(figures.previous.minutes)}</strong>
					<span class="muted">· {figures.previous.activeDays} jour(s) sur 7</span>
				</dd>
			</div>
		{/if}
		{#if figures.average !== null}
			<div>
				<dt>
					Moyenne par semaine
					<span class="muted">({figures.averageWeeks} semaine(s) complète(s))</span>
				</dt>
				<dd><strong>{formatMinutes(figures.average)}</strong></dd>
			</div>
		{/if}
		<div>
			<dt>Objectif fixé dans le programme</dt>
			<dd>
				{#if goal > 0}<strong>{goal} min</strong> <span class="muted">par semaine</span>{:else}<span
						class="muted"
					>
						aucun
					</span>{/if}
			</dd>
		</div>
	</dl>

	{#if periods.length > 1}
		<div class="periods" role="radiogroup" use:radioGroup aria-label="Période affichée">
			<span class="periods-label" aria-hidden="true">Période</span>
			{#each periods as p (p)}
				<button
					type="button"
					role="radio"
					aria-checked={period === p}
					class:selected={period === p}
					onclick={() => (period = p)}
				>
					{p} semaines
					{#if period === p}<span aria-hidden="true">✓</span>{/if}
				</button>
			{/each}
		</div>
	{/if}

	<ChartCanvas
		title="Minutes d’activité notées par semaine"
		{summary}
		config={chart}
		height={220}
	/>

	<h3 id="{uid}-weeks">Semaine par semaine <span class="muted">(la plus récente en haut)</span></h3>
	<div class="table-wrap">
		<table aria-labelledby="{uid}-weeks">
			<thead>
				<tr>
					<th scope="col">Semaine</th>
					{#each usedKinds as k (k)}<th scope="col">{ACTIVITY_LABELS[k]}</th>{/each}
					<th scope="col">Total (min){goal > 0 ? ' / objectif' : ''}</th>
					<th scope="col">Jours actifs</th>
					<th scope="col">Séances</th>
					<th scope="col">Écart avec la semaine d’avant</th>
				</tr>
			</thead>
			<tbody>
				{#each recentFirst as w (w.monday)}
					<tr>
						<th scope="row">
							{w.label}
							{#if w.current}<br /><span class="small muted">en cours</span>{/if}
							{#if w.paused}<br /><span class="small">pause décidée</span>{/if}
						</th>
						{#each usedKinds as k (k)}<td>{w.byKind[k] || '–'}</td>{/each}
						<td><strong>{total(w.minutes)}</strong></td>
						<td>{w.activeDays} / 7</td>
						<td>
							{w.sessions}
							{#if w.sessionMinutes > 0}<span class="small muted">
									{`· ${w.sessionMinutes} min`}
								</span>{/if}
						</td>
						<td>{w.current ? '—' : formatDiff(w.diff)}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
	<p class="small muted">
		Minutes notées par le patient (marche, vélo, autre) ; séances = séances du programme envoyées,
		avec la durée qu’il a notée. Semaine en cours pas encore finie : pas d’écart calculé.
	</p>

	<h3 id="{uid}-days">
		Jour par jour <span class="muted">(minutes notées, 4 dernières semaines)</span>
	</h3>
	<div class="table-wrap">
		<table class="days" aria-labelledby="{uid}-days">
			<thead>
				<tr>
					<th scope="col">Semaine</th>
					{#each WEEKDAY_SHORT as d (d)}<th scope="col">{d}</th>{/each}
				</tr>
			</thead>
			<tbody>
				{#each dayGrid as w (w.monday)}
					<tr>
						<th scope="row">{w.label}</th>
						{#each w.days as m, i (i)}
							<td>
								{#if m > 0}<strong>{m}</strong>{:else if w.current && i > todayIndex}<span
										class="sr-only"
									>
										à venir
									</span>{:else}<span class="muted">–</span>{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<details>
		<summary>Dernières saisies</summary>
		<ul>
			{#each recent as e (`${e.day}|${e.kind}`)}
				<li>
					{e.day.split('-').reverse().join('/')} — {ACTIVITY_LABELS[e.kind]} : {formatMinutes(
						e.minutes
					)}
				</li>
			{/each}
		</ul>
	</details>
{/if}

<style>
	.figures {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		gap: 0.75rem;
		margin: 0 0 1rem;
	}

	.figures div {
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		padding: 0.6rem 0.8rem;
	}

	.figures dt {
		font-size: 0.9rem;
	}

	.figures dd {
		margin: 0.25rem 0 0;
		font-size: 1.15rem;
	}

	.periods {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 0.75rem;
	}

	.periods-label {
		font-weight: 600;
	}

	.periods button {
		min-height: 48px;
		padding: 0.4rem 0.75rem;
		border: 2px solid var(--color-border);
		border-radius: 12px;
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.periods button.selected {
		border: 3px solid var(--color-primary-dark);
		background: var(--color-primary-soft);
	}

	.periods button:focus-visible {
		outline: 3px solid var(--color-primary-dark);
		outline-offset: 2px;
	}

	/* Bloc de référence des textes cachés (« à venir ») : sans lui, ils sortent du cadre qui
	   défile et élargissent toute la page sur téléphone (C16). */
	.table-wrap {
		position: relative;
	}

	table {
		width: 100%;
	}

	h3 {
		font-size: 1rem;
		margin: 1.25rem 0 0.5rem;
	}

	td,
	th {
		text-align: left;
	}

	.days td {
		text-align: center;
		font-variant-numeric: tabular-nums;
	}

	/* Zone cliquable du résumé à hauteur de doigt (WCAG 2.5.8, règle du projet). */
	summary {
		display: flex;
		align-items: center;
		min-height: var(--tap-min);
		cursor: pointer;
	}
</style>
