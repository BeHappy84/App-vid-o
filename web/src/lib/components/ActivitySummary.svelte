<!--
	Activité au quotidien du patient, pour le kiné (tâche B6) : minutes notées par semaine,
	objectif du programme s'il existe ; graphique avec résumé et tableau (règle du projet).
	Information seulement : l'app n'interprète pas et n'alerte pas.
-->
<script lang="ts">
	import {
		ACTIVITY_LABELS,
		formatMinutes,
		weeklyActivity,
		type ActivityEntry
	} from '#lib/activity.ts';
	import { activityChartConfig } from '#lib/charts.ts';
	import ChartCanvas from './ChartCanvas.svelte';

	interface Props {
		entries: ActivityEntry[];
		goal: number;
		/** Début du programme actif (« AAAA-MM-JJ ») : pas de semaine vide avant. */
		firstDay?: string | null;
		now?: Date;
	}

	let { entries, goal, firstDay = null, now = new Date() }: Props = $props();

	const weeks = $derived(weeklyActivity(entries, now, 8, firstDay));
	const recent = $derived([...entries].sort((a, b) => (a.day < b.day ? 1 : -1)).slice(0, 10));
	const summary = $derived(
		weeks.map((w) => `${w.label} : ${w.minutes} min sur ${w.activeDays} jour(s)`).join(', ') +
			(goal > 0 ? `. Objectif : ${goal} min par semaine.` : '. Pas d’objectif fixé.')
	);
</script>

{#if entries.length === 0}
	<p class="muted">
		Pas encore d’activité notée par le patient (marche, vélo…).
		{goal > 0 ? `Objectif fixé : ${goal} min par semaine.` : ''}
	</p>
{:else}
	<ChartCanvas
		title="Activité notée par le patient (minutes par semaine)"
		{summary}
		config={activityChartConfig(weeks, goal)}
		height={220}
	>
		<table>
			<thead>
				<tr>
					<th scope="col">Semaine</th>
					<th scope="col">Minutes</th>
					<th scope="col">Jours actifs</th>
				</tr>
			</thead>
			<tbody>
				{#each weeks as w (w.monday)}
					<tr>
						<td>{w.label}</td>
						<td>{goal > 0 ? `${w.minutes} / ${goal}` : w.minutes}</td>
						<td>{w.activeDays} / 7</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</ChartCanvas>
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
	/* Zone cliquable du résumé à hauteur de doigt (WCAG 2.5.8, règle du projet). */
	summary {
		display: flex;
		align-items: center;
		min-height: var(--tap-min);
		cursor: pointer;
	}
</style>
