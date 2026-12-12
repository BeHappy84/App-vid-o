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
	import PrintBar from '#lib/components/PrintBar.svelte';
	import ProgressCharts from '#lib/components/ProgressCharts.svelte';
	import { formatDate, formatDateTime, formatDay, parsePbDate } from '#lib/dates.ts';
	import { ALERT_TYPE_LABELS, FEELING_LABELS, ITEM_STATUS_LABELS } from '#lib/labels.ts';
	import { safeFileName } from '#lib/csv.ts';
	import { platform } from '#lib/platform.ts';
	import { formatDosage } from '#lib/program-items.ts';
	import { sessionsCsv } from '#lib/sessions-export.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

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
	function exportCsv() {
		const csv = sessionsCsv(data.sessions, data.sessionItems, data.items);
		const name = safeFileName(`seances ${data.patient.last_name} ${data.patient.first_name}`);
		platform.downloadFile(`${name}.csv`, new Blob([csv], { type: 'text/csv;charset=utf-8' }));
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
			<span aria-hidden="true">⬇</span>&nbsp;Exporter les séances (CSV, tableur)
		</button>
	{/if}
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
							{ITEM_STATUS_LABELS[item.status]}{item.pause_reason ? ` (${item.pause_reason})` : ''}
						</td>
						<td>
							{formatPercent(exerciseAdherence(doneCount(item.id), data.sessions.length))}
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</section>

	<section class="card">
		<h2>Évolution</h2>
		<ProgressCharts {program} sessions={data.sessions} {now} />
	</section>

	<section class="card">
		<h2>Alertes ({data.alerts.length})</h2>
		{#if data.alerts.length === 0}
			<p class="muted">Aucune alerte depuis le début du programme.</p>
		{:else}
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
		{/if}
	</section>

	<section class="card">
		<h2>Séances ({data.sessions.length})</h2>
		{#if data.sessions.length === 0}
			<p class="muted">Aucune séance enregistrée.</p>
		{:else}
			<table>
				<thead>
					<tr>
						<th scope="col">Date</th>
						<th scope="col">Douleur avant → après</th>
						<th scope="col">Douleur max. pendant</th>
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
							<td>{s.feeling ? FEELING_LABELS[s.feeling] : '—'}</td>
							<td>{summary(s.id)}</td>
							<td class="small">{s.comment || '—'}</td>
						</tr>
					{/each}
				</tbody>
			</table>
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
