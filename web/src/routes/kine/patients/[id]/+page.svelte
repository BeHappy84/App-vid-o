<script lang="ts">
	import AssessmentsPanel from '#lib/components/AssessmentsPanel.svelte';
	import StagesPanel from '#lib/components/StagesPanel.svelte';
	import RoutinesPanel from '#lib/components/RoutinesPanel.svelte';
	import { kinePauseSummary, programPause } from '#lib/program-pause.ts';
	import { goto, invalidate } from '$app/navigation';
	import { page } from '$app/state';
	import {
		exerciseAdherence,
		overallAdherence,
		weeklyAdherence,
		formatPercent
	} from '#lib/adherence.ts';
	import ActivitySummary from '#lib/components/ActivitySummary.svelte';
	import AdherenceBadge from '#lib/components/AdherenceBadge.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import FormNotice from '#lib/components/FormNotice.svelte';
	import InvitationPanel from '#lib/components/InvitationPanel.svelte';
	import LastSessionCard from '#lib/components/LastSessionCard.svelte';
	import { lastSessionSummary } from '#lib/last-session.ts';
	import NotesPanel from '#lib/components/NotesPanel.svelte';
	import ProgressCharts from '#lib/components/ProgressCharts.svelte';
	import { formatDateTime, formatDay, parsePbDate, pbToDay } from '#lib/dates.ts';
	import { localDay } from '#lib/session-flow.ts';
	import { toFormError } from '#lib/errors.ts';
	import {
		ALERT_TYPE_LABELS,
		FEELING_LABELS,
		ITEM_STATUS_LABELS,
		SIDE_LABELS
	} from '#lib/labels.ts';
	import { pb } from '#lib/pocketbase.ts';
	import { formatPrescription, formatSetsDone } from '#lib/program-items.ts';
	import { formatEffortDuration } from '#lib/effort.ts';
	import { formatEndMeasures } from '#lib/breathing.ts';
	import { weeklyCounts } from '#lib/charts.ts';
	import { csvFileName, sessionsCsv, weeklyCsv } from '#lib/csv-export.ts';
	import { platform } from '#lib/platform.ts';
	import type { ProgramItem } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	// Colonne « Mesures de fin » (FC, essoufflement, saturation) seulement s'il y en a.
	const hasEndMeasures = $derived(data.sessions.some((s) => formatEndMeasures(s) !== ''));
	let error = $state<string | null>(null);

	const patient = $derived(data.patient);
	const program = $derived(data.activeProgram);
	// Début du programme, jour du calendrier local (l'historique d'activité ne remonte pas avant).
	const programStartDay = $derived.by(() => {
		const start = program ? parsePbDate(program.start_date) : null;
		return start ? localDay(start) : null;
	});
	const fullName = $derived(`${patient.first_name} ${patient.last_name}`);

	// ---------- Assiduité (sur les séances du programme actif) ----------
	const now = new Date();
	const programSessions = $derived(
		program ? data.sessions.filter((s) => s.program === program.id) : []
	);
	const programDates = $derived(
		programSessions.map((s) => parsePbDate(s.performed_at)).filter((d): d is Date => d !== null)
	);
	const weekly = $derived(
		program ? weeklyAdherence(programDates, program.sessions_per_week, now) : null
	);
	const overall = $derived.by(() => {
		const start = program ? parsePbDate(program.start_date) : null;
		return program && start
			? overallAdherence(programDates, program.sessions_per_week, start, now)
			: null;
	});
	function itemAdherence(item: ProgramItem): number | null {
		const ids = new Set(programSessions.map((s) => s.id));
		const done = data.sessionItems.filter(
			(si) => si.program_item === item.id && si.done && ids.has(si.session)
		).length;
		return exerciseAdherence(done, programSessions.length);
	}

	// ---------- Dernière séance (idée 6) ----------
	const lastSession = $derived(
		lastSessionSummary(data.sessions, data.sessionItems, program, data.programs)
	);

	// ---------- Historique des séances ----------
	function itemsOf(sessionId: string) {
		return data.sessionItems
			.filter((si) => si.session === sessionId)
			.sort((a, b) => (a.expand?.program_item?.order ?? 0) - (b.expand?.program_item?.order ?? 0));
	}

	function sessionSummary(sessionId: string): string {
		const items = itemsOf(sessionId);
		if (items.length === 0) return '—';
		return `${items.filter((i) => i.done).length} / ${items.length}`;
	}

	// ---------- Export CSV (tâche A2) ----------
	const CSV = 'text/csv;charset=utf-8';

	// Navigateur : téléchargement ; app native : feuille de partage (A10). Une erreur (stockage
	// plein…) s'affiche comme les autres.
	async function saveFile(fileName: string, content: string) {
		error = null;
		try {
			await platform.download(fileName, content, CSV);
		} catch (err) {
			console.error(err);
			error = 'Le fichier n’a pas pu être créé. Réessaie.';
		}
	}

	function exportSessions() {
		void saveFile(
			csvFileName(fullName, 'seances', new Date()),
			sessionsCsv(data.sessions, data.sessionItems, data.programs)
		);
	}

	function exportWeeks() {
		if (!program) return;
		const start = parsePbDate(program.start_date);
		// Toutes les semaines depuis le début du programme (10 ans au plus).
		const weeks = weeklyCounts(programDates, start, new Date(), 520).map((w) => ({
			start: w.start,
			count: w.count,
			target: program.sessions_per_week
		}));
		void saveFile(csvFileName(fullName, 'assiduite', new Date()), weeklyCsv(program.title, weeks));
	}

	// ---------- Actions ----------
	async function run(action: () => Promise<unknown>) {
		error = null;
		try {
			await action();
			await invalidate('app:patient');
		} catch (err) {
			error = toFormError(err).message;
		}
	}

	function resume(item: ProgramItem) {
		const title = item.expand?.exercise?.title ?? 'cet exercice';
		const reason = item.pause_reason ? `\nMotif de la pause : ${item.pause_reason}` : '';
		if (!confirm(`Remettre en route « ${title} » ?${reason}`)) return;
		run(() =>
			pb.collection('program_items').update(item.id, { status: 'actif', pause_reason: '' })
		);
	}

	async function deletePatient() {
		if (
			!confirm(
				`Supprimer définitivement ${fullName} ?\nSon programme, ses séances, ses notes et ses invitations seront aussi supprimés.`
			)
		)
			return;
		error = null;
		try {
			await pb.collection('patients').delete(patient.id);
			await goto('/kine');
		} catch (err) {
			error = toFormError(err).message;
		}
	}
</script>

<svelte:head><title>{fullName} — KinéSuivi</title></svelte:head>

<p class="small"><a href="/kine">← Tableau de bord</a></p>

<div class="page-header">
	<h1>{fullName}</h1>
	<a class="btn btn-secondary btn-small" href="/kine/patients/{patient.id}/edit">Modifier</a>
	<button class="btn btn-danger btn-small" type="button" onclick={deletePatient}>Supprimer</button>
</div>

<p class="muted">
	{patient.reason || 'Motif non renseigné'}
	{#if patient.birth_year}· né(e) en {patient.birth_year}{/if}
</p>

<FormNotice message={error} />

{#if data.alerts.length > 0}
	<section class="notice notice-error stack" aria-label="Alertes non lues">
		{#each data.alerts as alert (alert.id)}
			<div class="alert-line">
				<p>
					<strong><span aria-hidden="true">⚠️</span> {ALERT_TYPE_LABELS[alert.type]}</strong> —
					{alert.message} <span class="small">({formatDateTime(alert.created)})</span>
				</p>
				<button
					class="btn btn-secondary btn-small"
					type="button"
					onclick={() => run(() => pb.collection('alerts').update(alert.id, { read: true }))}
				>
					Marquer comme lue
				</button>
			</div>
		{/each}
	</section>
{/if}

<!-- Dernière séance (idée 6) : en haut, lue en quelques secondes en début de séance. -->
<LastSessionCard summary={lastSession} {now} />

<div class="layout">
	<div class="main stack">
		<!-- Programme actif -->
		<section class="card" aria-labelledby="program-title">
			<header class="row">
				<h2 id="program-title">Programme actif</h2>
				<span class="spacer"></span>
				{#if program}
					<a
						class="btn btn-secondary btn-small"
						href="/kine/patients/{patient.id}/imprimer/programme"
					>
						<span aria-hidden="true">🖨</span>&nbsp;Fiche patient
					</a>
					<a
						class="btn btn-secondary btn-small"
						href="/kine/patients/{patient.id}/imprimer/rapport"
					>
						<span aria-hidden="true">🖨</span>&nbsp;Rapport de suivi
					</a>
					<a class="btn btn-secondary btn-small" href="/kine/programs/{program.id}/copier">
						Copier vers un autre patient
					</a>
					<a class="btn btn-small" href="/kine/programs/{program.id}">Modifier le programme</a>
				{:else}
					<a class="btn btn-small" href="/kine/programs/new?patient={patient.id}">
						Créer un programme
					</a>
					<a class="btn btn-secondary btn-small" href="/kine/modeles?patient={patient.id}">
						Partir d'un modèle
					</a>
				{/if}
			</header>

			{#if !program}
				<p class="empty">Aucun programme actif.</p>
			{:else}
				<p>
					<strong>{program.title}</strong>{#if program.goal}
						— {program.goal}{/if}
				</p>
				<p class="muted small">
					Depuis le {formatDay(program.start_date)}
					{#if program.end_date}jusqu'au {formatDay(program.end_date)}{/if}
					· {program.sessions_per_week} séance(s) / semaine · seuil de douleur {program.pain_threshold}/10
					· pause automatique {program.auto_pause_on_pain ? 'activée' : 'désactivée'}
					· alerte après {program.inactivity_days_alert} jours sans séance · {program.effort_threshold >
					0
						? `seuil d'effort ${program.effort_threshold}/10`
						: "pas d'alerte d'effort"}
					· {program.activity_goal_minutes > 0
						? `objectif d'activité ${program.activity_goal_minutes} min / semaine`
						: "pas d'objectif d'activité"}
				</p>
				{#if kinePauseSummary(programPause(program), now)}
					{@const pauseInfo = programPause(program)}
					<p class="notice notice-warn">
						<span aria-hidden="true">⏸</span>
						{kinePauseSummary(pauseInfo, now)}{#if pauseInfo?.note}
							{' '}— message au patient : « {pauseInfo.note} »{/if}
					</p>
				{/if}

				{#if data.items.length === 0}
					<p class="empty">Aucun exercice dans ce programme.</p>
				{:else}
					<ol class="items">
						{#each data.items as item (item.id)}
							<li class:paused={item.status !== 'actif'}>
								<div class="item-main">
									<strong>{item.expand?.exercise?.title ?? 'Exercice supprimé'}</strong>
									<div class="small">
										{formatPrescription(item)} · {SIDE_LABELS[item.side]}
										{#if item.load}· charge : {item.load}{/if}
									</div>
									{#if item.custom_instructions}
										<div class="muted small">Consigne : {item.custom_instructions}</div>
									{/if}
									{#if item.status === 'en_pause' && item.pause_reason}
										<div class="small">
											<strong>Motif de la pause :</strong>
											{item.pause_reason}
										</div>
									{/if}
								</div>
								<div class="item-side">
									<Badge
										tone={item.status === 'actif'
											? 'ok'
											: item.status === 'en_pause'
												? 'warn'
												: 'neutral'}
									>
										{ITEM_STATUS_LABELS[item.status]}
									</Badge>
									{#if item.status === 'en_pause'}
										<button
											class="btn btn-secondary btn-small"
											type="button"
											onclick={() => resume(item)}
										>
											Remettre en route
										</button>
									{/if}
								</div>
							</li>
						{/each}
					</ol>
				{/if}
			{/if}

			{#if data.programs.length > (program ? 1 : 0)}
				<details>
					<summary>
						Autres programmes, inactifs ({data.programs.length - (program ? 1 : 0)})
					</summary>
					<ul>
						{#each data.programs.filter((p) => !p.active) as p (p.id)}
							<li>
								<a href="/kine/programs/{p.id}">{p.title}</a>
								<span class="muted small">(depuis le {formatDay(p.start_date)})</span>
								·
								<a class="small" href="/kine/programs/{p.id}/copier">
									copier<span class="sr-only"> « {p.title} » vers un autre patient</span>
								</a>
							</li>
						{/each}
					</ul>
				</details>
			{/if}
		</section>

		<!-- Paliers de progression (B7) : juste après le programme, qu'ils modifient. -->
		{#if program}
			<StagesPanel
				{program}
				items={data.items}
				stages={data.stages}
				onchange={() => invalidate('app:patient')}
			/>
		{/if}

		<!-- Assiduité -->
		{#if program}
			<section class="card" aria-labelledby="adherence-title">
				<h2 id="adherence-title">Assiduité</h2>
				<div class="row">
					<span>7 derniers jours :</span>
					<AdherenceBadge ratio={weekly} label="Assiduité sur 7 jours" />
					<span class="spacer"></span>
					<span>Depuis le début :</span>
					<AdherenceBadge ratio={overall} label="Assiduité depuis le début" />
				</div>
				{#if data.items.length > 0 && programSessions.length > 0}
					<div class="table-wrap">
						<table>
							<caption class="sr-only">Assiduité par exercice</caption>
							<thead><tr><th scope="col">Exercice</th><th scope="col">Fait</th></tr></thead>
							<tbody>
								{#each data.items as item (item.id)}
									<tr>
										<td>{item.expand?.exercise?.title ?? '—'}</td>
										<td>{formatPercent(itemAdherence(item))}</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</div>
				{/if}
				<ProgressCharts {program} sessions={programSessions} {now} />
			</section>
		{/if}

		<!-- Activité au quotidien -->
		<section class="card" aria-labelledby="activity-title">
			<h2 id="activity-title">Activité au quotidien</h2>
			<ActivitySummary
				entries={data.activities}
				goal={program?.activity_goal_minutes ?? 0}
				sessions={data.sessions}
				firstDay={programStartDay}
				pause={program
					? { start: pbToDay(program.pause_start), end: pbToDay(program.pause_end) }
					: null}
				{now}
			/>
		</section>

		<!-- Mesures de suivi (A8) -->
		<AssessmentsPanel
			{patient}
			assessments={data.assessments}
			onchange={() => invalidate('app:patient')}
		/>

		<!-- Routines d'étirement rendues disponibles par le kiné (D17) -->
		<RoutinesPanel
			{patient}
			routines={data.routines}
			templates={data.routineTemplates}
			exercises={data.exerciseSlugs}
			preselected={page.url.searchParams.get('routine') ?? ''}
			onchange={() => invalidate('app:patient')}
		/>

		<!-- Historique -->
		<section class="card" aria-labelledby="history-title">
			<header class="row">
				<h2 id="history-title">Historique des séances ({data.sessions.length})</h2>
				<span class="spacer"></span>
				{#if platform.canDownload}
					<button
						class="btn btn-secondary btn-small"
						type="button"
						disabled={data.sessions.length === 0}
						onclick={exportSessions}
					>
						<span aria-hidden="true">⬇</span>&nbsp;Séances (CSV)
					</button>
					{#if program}
						<button class="btn btn-secondary btn-small" type="button" onclick={exportWeeks}>
							<span aria-hidden="true">⬇</span>&nbsp;Assiduité par semaine (CSV)
						</button>
					{/if}
				{/if}
			</header>
			{#if data.sessions.length === 0}
				<p class="empty">Aucune séance enregistrée.</p>
			{:else}
				<div class="table-wrap">
					<table>
						<thead>
							<tr>
								<th scope="col">Date</th>
								<th scope="col">Douleur avant → après</th>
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
									<td>{formatDateTime(s.performed_at)}</td>
									<td>
										{s.pain_before}/10 → <strong>{s.pain_after}/10</strong>
										{#if program && s.pain_after >= program.pain_threshold}
											<Badge tone="danger">≥ seuil</Badge>
										{/if}
									</td>
									<td>{formatEffortDuration(s)}</td>
									{#if hasEndMeasures}<td>{formatEndMeasures(s) || '—'}</td>{/if}
									<td>{s.feeling ? FEELING_LABELS[s.feeling] : '—'}</td>
									<td>
										{#if itemsOf(s.id).length === 0}
											—
										{:else}
											<details class="detail">
												<summary>{sessionSummary(s.id)}</summary>
												<ul>
													{#each itemsOf(s.id) as si (si.id)}
														<li>
															<span aria-hidden="true">{si.done ? '✓' : '✗'}</span>
															{si.expand?.program_item?.expand?.exercise?.title ?? 'Exercice'} :
															{si.done ? 'fait' : 'pas fait'} · {formatSetsDone(
																si.sets_done,
																si.expand?.program_item
															)}{si.pain > 0 ? ` · douleur ${si.pain}/10` : ''}
														</li>
													{/each}
												</ul>
											</details>
										{/if}
									</td>
									<td class="small">{s.comment || '—'}</td>
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</section>
	</div>

	<aside class="side stack">
		<InvitationPanel
			{patient}
			invitations={data.invitations}
			onchange={() => invalidate('app:patient')}
		/>
		<NotesPanel {patient} notes={data.notes} onchange={() => invalidate('app:patient')} />
	</aside>
</div>

<style>
	.alert-line {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.alert-line p {
		margin: 0;
		flex: 1 1 20rem;
	}

	.detail summary {
		cursor: pointer;
		font-weight: 600;
	}

	.detail ul {
		margin: 0.4rem 0 0;
		padding-left: 1rem;
		font-size: 0.9rem;
		min-width: 14rem;
	}

	.layout {
		display: grid;
		grid-template-columns: minmax(0, 2fr) minmax(min(100%, 16rem), 1fr);
		gap: 1.5rem;
		align-items: start;
		margin-top: 1rem;
	}

	@media (max-width: 900px) {
		.layout {
			/* minmax(0, …) : une colonne « 1fr » ne descend pas sous la largeur de son contenu le
			   plus large, ce qui poussait la page de côté sur téléphone. */
			grid-template-columns: minmax(0, 1fr);
		}
	}

	h2 {
		margin: 0 0 0.75rem;
	}

	header h2 {
		margin: 0;
	}

	.items {
		list-style: none;
		margin: 0;
		padding: 0;
		counter-reset: item;
	}

	.items li {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		padding: 0.75rem 0;
		border-top: 1px solid var(--color-border);
		counter-increment: item;
	}

	.items li::before {
		content: counter(item) '.';
		font-weight: 700;
		color: var(--color-text-muted);
	}

	.items li.paused {
		background: var(--color-paused-bg);
	}

	.item-main {
		flex: 1;
		min-width: 14rem;
	}

	.item-side {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 0.5rem;
	}

	details {
		margin-top: 1rem;
	}

	summary {
		cursor: pointer;
		min-height: 40px;
		display: flex;
		align-items: center;
	}
</style>
