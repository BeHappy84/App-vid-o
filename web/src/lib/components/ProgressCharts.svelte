<!--
	Suivi d'un programme : courbe de douleur (avant/après, seuil du kiné), séances par semaine
	(objectif du programme), effort ressenti (CR10), charge de séance (effort × durée) et FC de fin
	(B11, si le kiné la demande). Utilisé sur la fiche patient et dans le rapport imprimable.
-->
<script lang="ts">
	import ChartCanvas from './ChartCanvas.svelte';
	import {
		effortChartConfig,
		heartRateChartConfig,
		breathingChartConfig,
		painChartConfig,
		painSeries,
		weeklyChartConfig,
		weeklyCounts,
		weeklyLoadChartConfig
	} from '#lib/charts.ts';
	import { effortLabel, effortSeries, weeklyLoad } from '#lib/effort.ts';
	import { heartRateSeries, heartRateSummary } from '#lib/heart-rate.ts';
	import { breathingSeries, breathingSummary } from '#lib/breathing.ts';
	import { parsePbDate } from '#lib/dates.ts';
	import type { Program, Session } from '#lib/types.ts';

	interface Props {
		program: Program;
		/** Séances de CE programme. */
		sessions: Session[];
		now?: Date;
	}

	let { program, sessions, now = new Date() }: Props = $props();

	const points = $derived(painSeries(sessions));
	const weeks = $derived(
		weeklyCounts(
			sessions.map((s) => parsePbDate(s.performed_at)).filter((d): d is Date => d !== null),
			parsePbDate(program.start_date),
			now
		)
	);

	const painSummary = $derived.by(() => {
		if (points.length === 0) return 'Aucune séance.';
		const last = points[points.length - 1];
		const max = Math.max(...points.map((p) => p.after));
		return (
			`${points.length} séance(s). Dernière douleur après séance : ${last.after}/10 ` +
			`(le ${last.label}). Maximum : ${max}/10. Seuil fixé : ${program.pain_threshold}/10.`
		);
	});
	// ---------- Effort ressenti et charge ----------
	const efforts = $derived(effortSeries(sessions));
	const hasEffort = $derived(efforts.some((p) => p.effort !== null));
	const loads = $derived(weeklyLoad(sessions, parsePbDate(program.start_date), now));
	const effortThreshold = $derived(program.effort_threshold ?? 0);

	const effortSummary = $derived.by(() => {
		const known = efforts.filter((p) => p.effort !== null);
		if (known.length === 0) return 'Aucun effort renseigné.';
		const last = known[known.length - 1];
		const max = Math.max(...known.map((p) => p.effort ?? 0));
		return (
			`${known.length} séance(s) avec l'effort renseigné. Dernier effort : ${last.effort}/10 ` +
			`(le ${last.label}). Maximum : ${max}/10. ` +
			(effortThreshold > 0 ? `Seuil fixé : ${effortThreshold}/10.` : 'Pas de seuil fixé.')
		);
	});
	// ---------- Fréquence cardiaque de fin (B11) ----------
	const heartRates = $derived(heartRateSeries(sessions));
	const hrSettings = $derived({
		hr_target_min: program.hr_target_min ?? 0,
		hr_target_max: program.hr_target_max ?? 0,
		hr_alert: program.hr_alert ?? 0
	});

	// ---------- Essoufflement et saturation (B12) ----------
	const breathing = $derived(breathingSeries(sessions));
	const breathSettings = $derived({
		dyspnea_alert: program.dyspnea_alert ?? 0,
		spo2_alert: program.spo2_alert ?? 0
	});
	const hasDyspnea = $derived(breathing.some((p) => p.dyspnea !== null));
	const hasSpo2 = $derived(breathing.some((p) => p.spo2 !== null));

	const loadSummary = $derived(
		loads.map((w) => `${w.label} : ${w.load} UA, ${w.minutes} min`).join(', ') + '.'
	);

	const weeklySummary = $derived(
		weeks.map((w) => `${w.label} : ${w.count}`).join(', ') +
			`. Objectif : ${program.sessions_per_week} par semaine.`
	);
</script>

<div class="charts">
	{#if points.length > 0}
		<ChartCanvas
			title="Douleur (0 à 10)"
			summary={painSummary}
			config={painChartConfig(points, program.pain_threshold)}
		>
			<table>
				<thead>
					<tr><th scope="col">Séance</th><th scope="col">Avant</th><th scope="col">Après</th></tr>
				</thead>
				<tbody>
					{#each points as p, i (i)}
						<tr>
							<td>{p.label}</td>
							<td>{p.before}/10</td>
							<td>
								{p.after}/10{#if p.after >= program.pain_threshold}
									<strong> (≥ seuil)</strong>{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</ChartCanvas>
	{:else}
		<p class="muted">Pas encore de séance : la courbe de douleur apparaîtra ici.</p>
	{/if}

	{#if weeks.length > 0}
		<ChartCanvas
			title="Séances par semaine"
			summary={weeklySummary}
			config={weeklyChartConfig(weeks, program.sessions_per_week)}
			height={220}
		>
			<table>
				<thead><tr><th scope="col">Semaine</th><th scope="col">Séances</th></tr></thead>
				<tbody>
					{#each weeks as w (w.start.getTime())}
						<tr><td>{w.label}</td><td>{w.count} / {program.sessions_per_week}</td></tr>
					{/each}
				</tbody>
			</table>
		</ChartCanvas>
	{/if}

	{#if hasEffort}
		<ChartCanvas
			title="Effort ressenti en fin de séance (échelle CR10 de Borg)"
			summary={effortSummary}
			config={effortChartConfig(efforts, effortThreshold)}
		>
			<table>
				<thead>
					<tr>
						<th scope="col">Séance</th>
						<th scope="col">Effort</th>
						<th scope="col">Durée</th>
						<th scope="col">Charge (UA)</th>
					</tr>
				</thead>
				<tbody>
					{#each efforts as p, i (i)}
						<tr>
							<td>{p.label}</td>
							<td>
								{#if p.effort === null}
									—
								{:else}
									{p.effort}/10 ({effortLabel(
										p.effort
									)}){#if effortThreshold > 0 && p.effort >= effortThreshold}
										<strong> (≥ seuil)</strong>{/if}
								{/if}
							</td>
							<td>{p.duration === null ? '—' : `${p.duration} min`}</td>
							<td>{p.load ?? '—'}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</ChartCanvas>

		<ChartCanvas
			title="Charge par semaine (effort × minutes)"
			summary={loadSummary}
			config={weeklyLoadChartConfig(loads)}
			height={220}
		>
			<table>
				<thead>
					<tr>
						<th scope="col">Semaine</th>
						<th scope="col">Charge (UA)</th>
						<th scope="col">Minutes</th>
						<th scope="col">Séances avec effort et durée</th>
					</tr>
				</thead>
				<tbody>
					{#each loads as w (w.start.getTime())}
						<tr>
							<td>{w.label}</td>
							<td>{w.load}</td>
							<td>{w.minutes}</td>
							<td>{w.withLoad} / {w.sessions}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</ChartCanvas>
		<p class="muted small">
			Charge de séance = effort ressenti × durée en minutes (méthode de Foster, 2001), en unités
			arbitraires (UA). Une information pour toi : l'app n'en tire aucune conclusion.
		</p>
	{/if}

	{#if heartRates.length > 0}
		<ChartCanvas
			title="Fréquence cardiaque en fin de séance"
			summary={heartRateSummary(heartRates, hrSettings)}
			config={heartRateChartConfig(heartRates, hrSettings)}
		>
			<table>
				<thead>
					<tr>
						<th scope="col">Séance</th>
						<th scope="col">FC de fin</th>
						<th scope="col">Effort</th>
					</tr>
				</thead>
				<tbody>
					{#each heartRates as p, i (i)}
						<tr>
							<td>{p.label}</td>
							<td>
								{p.heartRate}/min{#if hrSettings.hr_alert > 0 && p.heartRate >= hrSettings.hr_alert}
									<strong> (≥ seuil)</strong>{/if}
							</td>
							<td>{p.effort === null ? '—' : `${p.effort}/10`}</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</ChartCanvas>
	{/if}

	{#if breathing.length > 0}
		{#if hasDyspnea}
			<ChartCanvas
				title="Essoufflement en fin de séance"
				summary={breathingSummary(breathing, breathSettings)}
				config={breathingChartConfig(breathing, 'dyspnea', breathSettings.dyspnea_alert)}
			>
				{@render breathingTable()}
			</ChartCanvas>
		{/if}
		{#if hasSpo2}
			<ChartCanvas
				title="Saturation en fin de séance"
				summary={breathingSummary(breathing, breathSettings)}
				config={breathingChartConfig(breathing, 'spo2', breathSettings.spo2_alert)}
			>
				{@render breathingTable()}
			</ChartCanvas>
		{/if}
	{/if}
</div>

{#snippet breathingTable()}
	<table>
		<thead>
			<tr>
				<th scope="col">Séance</th>
				<th scope="col">Essoufflement</th>
				<th scope="col">Saturation</th>
			</tr>
		</thead>
		<tbody>
			{#each breathing as p, i (i)}
				<tr>
					<td>{p.label}</td>
					<td>
						{p.dyspnea === null
							? '—'
							: `${p.dyspnea}/10`}{#if p.dyspnea !== null && breathSettings.dyspnea_alert > 0 && p.dyspnea >= breathSettings.dyspnea_alert}
							<strong> (≥ seuil)</strong>{/if}
					</td>
					<td>
						{p.spo2 === null
							? '—'
							: `${p.spo2} %`}{#if p.spo2 !== null && breathSettings.spo2_alert > 0 && p.spo2 <= breathSettings.spo2_alert}
							<strong> (≤ seuil)</strong>{/if}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>
{/snippet}

<style>
	.charts {
		display: grid;
		gap: 1.5rem;
		margin-top: 1rem;
	}
</style>
