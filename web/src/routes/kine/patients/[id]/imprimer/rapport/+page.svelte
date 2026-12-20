<!--
	Rapport de suivi du programme actif, pour le kiné (dossier, transmission) : assiduité,
	courbes, séances et alertes. Aucune interprétation : uniquement ce qui a été enregistré.
-->
<script lang="ts">
	import {
		exerciseAdherence,
		formatPercent,
		overallAdherence,
		weeklyAdherence
	} from '#lib/adherence.ts';
	import AdherenceBadge from '#lib/components/AdherenceBadge.svelte';
	import FormNotice from '#lib/components/FormNotice.svelte';
	import PrintBar from '#lib/components/PrintBar.svelte';
	import ProgressCharts from '#lib/components/ProgressCharts.svelte';
	import {
		ASSESSMENT_TESTS,
		conditionChanges,
		conditionsText,
		formatAssessmentValue,
		formatDay as formatTestDay,
		seriesByTest,
		seriesSummary
	} from '#lib/assessments.ts';
	import { formatEffortDuration } from '#lib/effort.ts';
	import { formatEndMeasures } from '#lib/breathing.ts';
	import { formatDate, formatDateTime, formatDay, parsePbDate } from '#lib/dates.ts';
	import { ALERT_TYPE_LABELS, FEELING_LABELS, ITEM_STATUS_LABELS } from '#lib/labels.ts';
	import { csvFileName } from '#lib/csv-export.ts';
	import { platform } from '#lib/platform.ts';
	import { formatDosage } from '#lib/program-items.ts';
	import { sessionDetailCsv } from '#lib/sessions-export.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// Colonne « Mesures de fin » (FC, essoufflement, saturation) seulement s'il y en a.
	const hasEndMeasures = $derived(data.sessions.some((s) => formatEndMeasures(s) !== ''));

	const now = new Date();
	const program = $derived(data.program);
	const dates = $derived(
		data.sessions.map((s) => parsePbDate(s.performed_at)).filter((d): d is Date => d !== null)
	);
	const weekly = $derived(weeklyAdherence(dates, program.sessions_per_week, now));
	const overall = $derived.by(() => {
		const start = parsePbDate(program.start_date);
		return start ? overallAdherence(dates, program.sessions_per_week, start, now) : null;
	});
	const doneCount = (itemId: string) =>
		data.sessionItems.filter((si) => si.program_item === itemId && si.done).length;
	const summary = (sessionId: string) => {
		const items = data.sessionItems.filter((si) => si.session === sessionId);
		return items.length ? `${items.filter((i) => i.done).length} / ${items.length}` : '—';
	};
	// Export CSV détaillé par exercice (même format que les exports A2 ; navigateur :
	// téléchargement, app native : feuille de partage).
	let exportError = $state<string | null>(null);
	async function exportCsv() {
		exportError = null;
		try {
			await platform.download(
				csvFileName(
					`${data.patient.first_name} ${data.patient.last_name}`,
					'detail-exercices',
					new Date()
				),
				sessionDetailCsv(data.sessions, data.sessionItems, data.items),
				'text/csv;charset=utf-8'
			);
		} catch (err) {
			console.error(err);
			exportError = 'Le fichier n’a pas pu être créé. Réessaie.';
		}
	}
	const maxPain = (sessionId: string) => {
		const pains = data.sessionItems.filter((si) => si.session === sessionId).map((i) => i.pain);
		return pains.length ? Math.max(...pains) : 0;
	};
</script>

<svelte:head>
	<title>Rapport de suivi — {data.patient.first_name} {data.patient.last_name}</title>
</svelte:head>

<PrintBar back={`/kine/patients/${data.patient.id}`}>
	{#if platform.canDownload}
		<button class="btn btn-secondary" type="button" onclick={exportCsv}>
			<span aria-hidden="true">⬇</span>&nbsp;Exporter le détail par exercice (CSV, tableur)
		</button>
	{/if}
	<FormNotice message={exportError} />
</PrintBar>

<article class="report stack">
	<header>
		<h1>Rapport de suivi</h1>
		<p class="big"><strong>{data.patient.first_name} {data.patient.last_name}</strong></p>
		<p>
			{#if data.patient.birth_year}Né(e) en {data.patient.birth_year} ·
			{/if}{data.patient.reason || 'Motif non renseigné'}
		</p>
		<p>
			Programme « {program.title} », depuis le {formatDay(program.start_date)} ·
			{program.sessions_per_week} séance(s)/semaine · seuil de douleur {program.pain_threshold}/10 ·
			pause automatique {program.auto_pause_on_pain ? 'activée' : 'désactivée'}
		</p>
		<p class="muted small">Édité le {formatDateTime(now)}. Prototype : données fictives.</p>
	</header>

	<section class="card">
		<h2>Assiduité</h2>
		<p class="row">
			<span>7 derniers jours :</span>
			<AdherenceBadge ratio={weekly} label="Assiduité sur 7 jours" />
			<span>Depuis le début :</span>
			<AdherenceBadge ratio={overall} label="Assiduité depuis le début" />
			<span>Séances enregistrées : <strong>{data.sessions.length}</strong></span>
		</p>
		<div class="table-wrap">
			<table>
				<thead>
					<tr>
						<th scope="col">Exercice</th>
						<th scope="col">Dosage</th>
						<th scope="col">Statut</th>
						<th scope="col">Fait</th>
					</tr>
				</thead>
				<tbody>
					{#each data.items as item (item.id)}
						<tr>
							<td>{item.expand?.exercise?.title ?? '—'}</td>
							<td>{formatDosage(item)}</td>
							<td>
								{ITEM_STATUS_LABELS[item.status]}{item.pause_reason
									? ` (${item.pause_reason})`
									: ''}
							</td>
							<td>
								{formatPercent(exerciseAdherence(doneCount(item.id), data.sessions.length))}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	</section>

	<section class="card">
		<h2>Évolution</h2>
		<ProgressCharts {program} sessions={data.sessions} {now} />
	</section>

	{#if data.assessments.length > 0}
		<section class="card">
			<h2>Mesures de suivi</h2>
			{#each seriesByTest(data.assessments) as s (s.test)}
				<h3>{ASSESSMENT_TESTS[s.test].label}</h3>
				<p>{seriesSummary(s)}</p>
				<div class="table-wrap">
					<table>
						<thead>
							<tr>
								<th scope="col">Date</th>
								<th scope="col">Résultat</th>
								<th scope="col">FC fin</th>
								<th scope="col">Effort</th>
								<th scope="col">Conditions</th>
								<th scope="col">Remarques</th>
							</tr>
						</thead>
						<tbody>
							{#each s.points as a, i (a.id)}
								<tr>
									<td>{formatTestDay(a.day)}</td>
									<td>{formatAssessmentValue(a.test, a.value)}</td>
									<td>{a.heart_rate ? `${a.heart_rate} bpm` : '—'}</td>
									<td>{a.effort ? `${a.effort}/10` : '—'}</td>
									<td>
										{conditionsText(a) || '—'}
										{#if conditionChanges(s.points[i - 1], a).length > 0}
											<br /><em>
												Différent de la mesure précédente : {conditionChanges(
													s.points[i - 1],
													a
												).join(' ; ')}.
											</em>
										{/if}
									</td>
									<td>{a.note || '—'}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/each}
		</section>
	{/if}

	<section class="card">
		<h2>Alertes ({data.alerts.length})</h2>
		{#if data.alerts.length === 0}
			<p class="muted">Aucune alerte depuis le début du programme.</p>
		{:else}
			<div class="table-wrap">
				<table>
					<thead>
						<tr>
							<th scope="col">Date</th>
							<th scope="col">Type</th>
							<th scope="col">Détail</th>
							<th scope="col">Lue</th>
						</tr>
					</thead>
					<tbody>
						{#each data.alerts as a (a.id)}
							<tr>
								<td>{formatDateTime(a.created)}</td>
								<td>{ALERT_TYPE_LABELS[a.type]}</td>
								<td>{a.message}</td>
								<td>{a.read ? 'oui' : 'non'}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</section>

	<section class="card">
		<h2>Séances ({data.sessions.length})</h2>
		{#if data.sessions.length === 0}
			<p class="muted">Aucune séance enregistrée.</p>
		{:else}
			<div class="table-wrap">
				<table>
					<thead>
						<tr>
							<th scope="col">Date</th>
							<th scope="col">Douleur avant → après</th>
							<th scope="col">Douleur max. pendant</th>
							<th scope="col">Effort · durée</th>
							{#if hasEndMeasures}<th scope="col">Mesures de fin</th>{/if}
							<th scope="col">Ressenti</th>
							<th scope="col">Exercices faits</th>
							<th scope="col">Commentaire</th>
						</tr>
					</thead>
					<tbody>
						{#each data.sessions as s (s.id)}
							<tr>
								<td>{formatDate(s.performed_at)}</td>
								<td>{s.pain_before}/10 → {s.pain_after}/10</td>
								<td>{maxPain(s.id)}/10</td>
								<td>{formatEffortDuration(s)}</td>
								{#if hasEndMeasures}<td>{formatEndMeasures(s) || '—'}</td>{/if}
								<td>{s.feeling ? FEELING_LABELS[s.feeling] : '—'}</td>
								<td>{summary(s.id)}</td>
								<td class="small">{s.comment || '—'}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</div>
		{/if}
	</section>
</article>

<style>
	.report {
		max-width: 60rem;
	}

	h1 {
		margin: 0 0 0.5rem;
	}

	header p {
		margin: 0.25rem 0;
	}

	.big {
		font-size: 1.2rem;
	}

	table {
		font-size: 0.95rem;
	}

	@media print {
		table {
			font-size: 9.5pt;
		}

		tr {
			break-inside: avoid;
		}
	}
</style>
