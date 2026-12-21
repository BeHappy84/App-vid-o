<script lang="ts">
	import { invalidate } from '$app/navigation';
	import AdherenceBadge from '#lib/components/AdherenceBadge.svelte';
	import Badge from '#lib/components/Badge.svelte';
	import FormNotice from '#lib/components/FormNotice.svelte';
	import { formatDateTime, formatDay, formatRelativeDays } from '#lib/dates.ts';
	import { dosageSummary } from '#lib/stages.ts';
	import { toFormError } from '#lib/errors.ts';
	import { ALERT_TYPE_LABELS } from '#lib/labels.ts';
	import {
		FILTER_LABELS,
		SORT_LABELS,
		filterCounts,
		isRowSort,
		listStatus,
		matchesFilter,
		sortRows,
		type RowFilter,
		type RowSort
	} from '#lib/dashboard.ts';
	import { searchPatients } from '#lib/patient-search.ts';
	import { platform } from '#lib/platform.ts';
	import { radioGroup } from '#lib/radio-group.ts';
	import { pb } from '#lib/pocketbase.ts';
	import type { Alert } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let error = $state<string | null>(null);
	let query = $state('');
	// Tri et filtre (idée 19) : le tri choisi est gardé sur l'appareil ; le filtre repart de
	// « Tous » à chaque visite (un patient caché par un filtre oublié serait un piège).
	const SORT_KEY = 'kine-dashboard-sort';
	const savedSort = platform.storage.get(SORT_KEY);
	let sort = $state<RowSort>(isRowSort(savedSort) ? savedSort : 'attention');
	let filter = $state<RowFilter>('all');
	const FILTERS: RowFilter[] = ['all', 'alerts', 'idle', 'stages'];
	const counts = $derived(filterCounts(data.rows));

	function chooseSort(value: string) {
		if (!isRowSort(value)) return;
		sort = value;
		if (value === 'attention') platform.storage.remove(SORT_KEY);
		else platform.storage.set(SORT_KEY, value);
	}

	// Recherche dans « Mes patients » (accents et casse ignorés, patient-search.ts), puis filtre
	// et tri.
	const rows = $derived.by(() => {
		const found = new Set(
			searchPatients(
				data.rows.map((r) => r.patient),
				query
			)
		);
		return sortRows(
			data.rows.filter((r) => found.has(r.patient) && matchesFilter(r, filter)),
			sort
		);
	});

	const fullName = (p: { first_name: string; last_name: string }) =>
		`${p.first_name} ${p.last_name}`;

	async function markRead(alert: Alert) {
		error = null;
		try {
			await pb.collection('alerts').update(alert.id, { read: true });
			await invalidate('app:dashboard');
		} catch (err) {
			error = toFormError(err).message;
		}
	}
</script>

<svelte:head><title>Tableau de bord — KinéSuivi</title></svelte:head>

<div class="page-header">
	<h1>Tableau de bord</h1>
	<a class="btn" href="/kine/patients/new">+ Nouveau patient</a>
</div>

<FormNotice message={error} />

<section class="card alerts" aria-labelledby="alerts-title">
	<h2 id="alerts-title">
		Alertes non lues
		{#if data.alerts.length > 0}<Badge tone="danger">{data.alerts.length}</Badge>{/if}
	</h2>
	{#if data.alerts.length === 0}
		<p class="muted">Aucune alerte. <span aria-hidden="true">✓</span></p>
	{:else}
		<ul>
			{#each data.alerts as alert (alert.id)}
				<li>
					<Badge tone={alert.type === 'douleur_elevee' ? 'danger' : 'warn'}>
						<span aria-hidden="true">⚠️</span>
						{ALERT_TYPE_LABELS[alert.type]}
					</Badge>
					<div class="alert-body">
						{#if alert.expand?.patient}
							<a href="/kine/patients/{alert.patient}">{fullName(alert.expand.patient)}</a> —
						{/if}
						{alert.message}
						<span class="muted small">({formatDateTime(alert.created)})</span>
					</div>
					<button class="btn btn-secondary btn-small" type="button" onclick={() => markRead(alert)}>
						Marquer comme lue
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</section>

{#if data.dueStages.length > 0}
	<!-- Paliers de progression (B7) : rappel seulement, le kiné applique depuis la fiche. -->
	<section class="card stages" aria-labelledby="stages-title">
		<h2 id="stages-title">
			Paliers prêts à appliquer <Badge tone="warn">{data.dueStages.length}</Badge>
		</h2>
		<ul>
			{#each data.dueStages as stage (stage.id)}
				{@const item = stage.expand?.item}
				{@const patient = item?.expand?.program?.expand?.patient}
				<li>
					<span aria-hidden="true">⏰</span>
					{#if patient}
						<a href="/kine/patients/{patient.id}#stages-title">{fullName(patient)}</a> —
					{/if}
					{item?.expand?.exercise?.title ?? 'Exercice'} : {dosageSummary(stage)}
					<span class="muted small">(prévu le {formatDay(stage.due_day)})</span>
				</li>
			{/each}
		</ul>
		<p class="muted small">Ouvre la fiche du patient pour appliquer le palier.</p>
	</section>
{/if}

<section class="card" aria-labelledby="patients-title">
	<h2 id="patients-title">Mes patients ({data.rows.length})</h2>

	{#if data.rows.length === 0}
		<p class="empty">
			Aucun patient pour l'instant. <a href="/kine/patients/new">Crée ton premier patient</a>
			(données fictives uniquement).
		</p>
	{:else}
		<div class="search">
			<label for="patients-search">Chercher un patient</label>
			<input
				id="patients-search"
				type="search"
				autocomplete="off"
				spellcheck="false"
				enterkeyhint="search"
				aria-describedby="patients-search-status"
				aria-controls="patients-table"
				bind:value={query}
			/>
		</div>
		<div class="tools">
			<div class="sort">
				<label for="patients-sort">Trier</label>
				<select
					id="patients-sort"
					value={sort}
					onchange={(e) => chooseSort(e.currentTarget.value)}
					aria-controls="patients-table"
				>
					{#each Object.entries(SORT_LABELS) as [value, label] (value)}
						<option {value}>{label}</option>
					{/each}
				</select>
			</div>
			<div class="filter">
				<span id="patients-filter-label" class="filter-label">Afficher</span>
				<div
					class="choice"
					role="radiogroup"
					use:radioGroup
					aria-labelledby="patients-filter-label"
					aria-controls="patients-table"
				>
					{#each FILTERS as f (f)}
						<button
							type="button"
							role="radio"
							aria-checked={filter === f}
							class:selected={filter === f}
							onclick={() => (filter = f)}
						>
							{FILTER_LABELS[f]} ({counts[f]})
							{#if filter === f}<span aria-hidden="true">✓</span>{/if}
						</button>
					{/each}
				</div>
				<p class="muted small hint">
					« Sans séance » : aucune séance depuis le nombre de jours fixé dans son programme (rien
					pendant une pause).
				</p>
			</div>
		</div>
		<p id="patients-search-status" class="muted small status" role="status">
			{listStatus(rows.length, data.rows.length, query, filter)}
		</p>
		<div class="table-wrap">
			<table id="patients-table">
				<thead>
					<tr>
						<th scope="col">Patient</th>
						<th scope="col">Programme actif</th>
						<th scope="col">Assiduité 7 j</th>
						<th scope="col">Dernière séance</th>
						<th scope="col">Alertes</th>
						<th scope="col">Compte</th>
					</tr>
				</thead>
				<tbody>
					{#each rows as row (row.patient.id)}
						<tr>
							<td>
								<a href="/kine/patients/{row.patient.id}">
									<strong>{fullName(row.patient)}</strong>
								</a>
								{#if row.patient.reason}<div class="muted small">{row.patient.reason}</div>{/if}
							</td>
							<td>
								{#if row.program}
									{row.program.title}
									<div class="muted small">{row.program.sessions_per_week} séance(s) / semaine</div>
								{:else}
									<span class="muted">Aucun</span>
								{/if}
							</td>
							<td>
								<AdherenceBadge ratio={row.weekly} />
								{#if row.program}
									<div class="muted small">
										{row.sessionsLast7Days} / {row.program.sessions_per_week} séance(s)
									</div>
								{/if}
							</td>
							<td>
								{row.lastSession ? formatRelativeDays(row.lastSession) : 'Aucune'}
								{#if row.idle?.reached}
									<div class="small flag">
										<span aria-hidden="true">⏱</span> ton seuil de {row.idle.days} j atteint
									</div>
								{:else if row.idle?.paused}
									<div class="muted small">programme en pause</div>
								{/if}
								{#if row.dueStages > 0}
									<div class="small">
										<a href="/kine/patients/{row.patient.id}#stages-title">
											<span aria-hidden="true">⏰</span>
											{row.dueStages > 1 ? `${row.dueStages} paliers prêts` : 'Palier prêt'}
										</a>
									</div>
								{/if}
							</td>
							<td>
								{#if row.unreadAlerts > 0}
									<Badge tone="danger">
										<span aria-hidden="true">⚠️</span>
										{row.unreadAlerts}
									</Badge>
								{:else}
									<span class="muted">0</span>
								{/if}
							</td>
							<td>
								{#if row.account === 'active'}
									<Badge tone="ok"><span aria-hidden="true">✓</span> Actif</Badge>
								{:else if row.account === 'invited'}
									<Badge tone="info">Invitation en attente</Badge>
								{:else}
									<Badge>Pas de compte</Badge>
								{/if}
							</td>
						</tr>
					{/each}
				</tbody>
			</table>
		</div>
	{/if}
</section>

<style>
	section + section {
		margin-top: 1.5rem;
	}

	h2 {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.alerts ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.alerts li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1rem;
		padding: 0.6rem 0;
		border-top: 1px solid var(--color-border);
	}

	.stages ul {
		margin: 0;
		padding-left: 0;
		list-style: none;
	}

	.stages li {
		padding: 0.5rem 0;
		border-top: 1px solid var(--color-border);
	}

	.search {
		max-width: 28rem;
		margin-bottom: 0.75rem;
	}

	.status {
		margin: 0.25rem 0 0.75rem;
	}

	.tools {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: 0.75rem 1.5rem;
	}

	.sort select {
		display: block;
		min-height: 48px;
		max-width: 100%;
	}

	.filter {
		flex: 1 1 20rem;
		min-width: 0;
	}

	.filter-label {
		display: block;
		font-weight: 600;
		margin-bottom: 0.25rem;
	}

	.choice {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.choice button {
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

	.choice button.selected {
		border: 3px solid var(--color-primary-dark);
		background: var(--color-primary-soft);
	}

	.choice button:focus-visible {
		outline: 3px solid var(--color-primary-dark);
		outline-offset: 2px;
	}

	.flag {
		font-weight: 700;
	}

	.hint {
		margin: 0.25rem 0 0;
	}

	.alert-body {
		flex: 1;
		min-width: 14rem;
	}
</style>
