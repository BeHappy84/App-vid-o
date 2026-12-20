<!--
	Mesures de suivi (tâche A8), fiche patient côté kiné : saisie d'un test fonctionnel
	(lever de chaise 30 s, Timed Up and Go, marche 6 min), puis une courbe par test avec son
	résumé et son tableau (règle du projet). L'app n'interprète pas : valeurs telles quelles.
-->
<script lang="ts">
	import ChartCanvas from './ChartCanvas.svelte';
	import FieldError from './FieldError.svelte';
	import FormNotice from './FormNotice.svelte';
	import {
		AID_LABELS,
		AID_ORDER,
		ASSESSMENT_ORDER,
		ASSESSMENT_TESTS,
		CONDITION_FIELDS,
		EMPTY_CONDITIONS,
		checkDraft,
		conditionChanges,
		conditionsText,
		draftFromAssessment,
		formatAssessmentValue,
		formatDay,
		seriesByTest,
		seriesSummary,
		type AssessmentDraft
	} from '#lib/assessments.ts';
	import { auth } from '#lib/auth.svelte.ts';
	import { assessmentChartConfig } from '#lib/charts.ts';
	import { assessmentsCsv, csvFileName } from '#lib/csv-export.ts';
	import { platform } from '#lib/platform.ts';
	import { toFormError } from '#lib/errors.ts';
	import { pb } from '#lib/pocketbase.ts';
	import { localDay } from '#lib/session-flow.ts';
	import type { Assessment, Patient } from '#lib/types.ts';

	let {
		patient,
		assessments,
		onchange
	}: { patient: Patient; assessments: Assessment[]; onchange: () => unknown } = $props();

	const emptyDraft = (): AssessmentDraft => ({
		test: 'lever_chaise_30s',
		day: localDay(new Date()),
		value: '',
		heartRate: '',
		effort: '',
		note: '',
		...EMPTY_CONDITIONS
	});

	let draft = $state<AssessmentDraft>(emptyDraft());
	let editingId = $state<string | null>(null);
	let fieldError = $state<{ field: string; message: string } | null>(null);
	let error = $state<string | null>(null);
	let busy = $state(false);
	let saved = $state<string | null>(null);

	const def = $derived(ASSESSMENT_TESTS[draft.test]);
	const conditions = $derived(CONDITION_FIELDS[draft.test]);
	const series = $derived(seriesByTest(assessments));
	const errorFor = (field: string) =>
		fieldError?.field === field ? fieldError.message : undefined;

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		error = null;
		saved = null;
		const check = checkDraft(draft, localDay(new Date()));
		if (!check.ok) {
			fieldError = { field: check.field, message: check.message };
			document.getElementById(`assessment-${check.field}`)?.focus();
			return;
		}
		fieldError = null;
		busy = true;
		try {
			if (editingId) {
				await pb.collection('assessments').update(editingId, check.data);
			} else {
				await pb
					.collection('assessments')
					.create({ ...check.data, patient: patient.id, kine: auth.user?.id });
			}
			saved = `${ASSESSMENT_TESTS[check.data.test].label} : ${formatAssessmentValue(check.data.test, check.data.value)} le ${formatDay(check.data.day)} — enregistré.`;
			const keepTest = draft.test;
			draft = { ...emptyDraft(), test: keepTest };
			editingId = null;
			await onchange();
		} catch (err) {
			error = toFormError(err).message;
		} finally {
			busy = false;
		}
	}

	function edit(a: Assessment) {
		editingId = a.id;
		fieldError = null;
		saved = null;
		draft = draftFromAssessment(a);
		document.getElementById('assessment-test')?.focus();
	}

	function cancelEdit() {
		editingId = null;
		fieldError = null;
		draft = emptyDraft();
	}

	// Export CSV (A12), même format que les autres exports (A2).
	async function exportCsv() {
		error = null;
		try {
			await platform.download(
				csvFileName(`${patient.first_name} ${patient.last_name}`, 'mesures', new Date()),
				assessmentsCsv(assessments),
				'text/csv;charset=utf-8'
			);
		} catch (err) {
			console.error(err);
			error = 'Le fichier n’a pas pu être créé. Réessaie.';
		}
	}

	async function remove(a: Assessment) {
		const label = `${ASSESSMENT_TESTS[a.test].label} du ${formatDay(a.day)}`;
		if (!confirm(`Supprimer la mesure « ${label} » ?`)) return;
		busy = true;
		error = null;
		try {
			await pb.collection('assessments').delete(a.id);
			if (editingId === a.id) cancelEdit();
			await onchange();
		} catch (err) {
			error = toFormError(err).message;
		} finally {
			busy = false;
		}
	}
</script>

<section class="card stack" aria-labelledby="assessments-title">
	<h2 id="assessments-title">Mesures de suivi</h2>
	<p class="muted small">
		Tests fonctionnels répétés, saisis par toi. Le patient voit ses résultats, sans interprétation
		de l’app.
	</p>

	<form class="stack" onsubmit={submit} novalidate>
		<h3>{editingId ? 'Modifier la mesure' : 'Nouvelle mesure'}</h3>
		<FormNotice message={error} />
		<div class="form-grid">
			<div>
				<label for="assessment-test">Test</label>
				<select id="assessment-test" bind:value={draft.test} disabled={editingId !== null}>
					{#each ASSESSMENT_ORDER as test (test)}
						<option value={test}>{ASSESSMENT_TESTS[test].label}</option>
					{/each}
				</select>
			</div>
			<div>
				<label for="assessment-day">Date du test</label>
				<input
					id="assessment-day"
					type="date"
					max={localDay(new Date())}
					bind:value={draft.day}
					aria-invalid={!!errorFor('day')}
					aria-describedby="assessment-day-error"
				/>
				<FieldError id="assessment-day-error" message={errorFor('day')} />
			</div>
			<div>
				<label for="assessment-value">Résultat ({def.unitLong})</label>
				<input
					id="assessment-value"
					inputmode={def.step < 1 ? 'decimal' : 'numeric'}
					autocomplete="off"
					bind:value={draft.value}
					aria-invalid={!!errorFor('value')}
					aria-describedby="assessment-value-error"
				/>
				<FieldError id="assessment-value-error" message={errorFor('value')} />
			</div>
			<div>
				<label for="assessment-heartRate">
					FC en fin de test <span class="muted">(facultatif, bpm)</span>
				</label>
				<input
					id="assessment-heartRate"
					inputmode="numeric"
					autocomplete="off"
					bind:value={draft.heartRate}
					aria-invalid={!!errorFor('heartRate')}
					aria-describedby="assessment-heartRate-error"
				/>
				<FieldError id="assessment-heartRate-error" message={errorFor('heartRate')} />
			</div>
			<div>
				<label for="assessment-effort">
					Effort ressenti en fin de test <span class="muted">(facultatif, Borg 0 à 10)</span>
				</label>
				<input
					id="assessment-effort"
					inputmode="numeric"
					autocomplete="off"
					bind:value={draft.effort}
					aria-invalid={!!errorFor('effort')}
					aria-describedby="assessment-effort-error"
				/>
				<FieldError id="assessment-effort-error" message={errorFor('effort')} />
			</div>
		</div>
		{#if conditions.length > 0}
			<fieldset class="conditions">
				<legend>Conditions du test <span class="muted">(facultatif)</span></legend>
				<p class="muted small">
					À garder identiques d’une fois à l’autre pour comparer les mesures (protocole ci-dessous).
				</p>
				<div class="form-grid">
					{#if conditions.includes('aid')}
						<div>
							<label for="assessment-aid">Aide technique</label>
							<select id="assessment-aid" bind:value={draft.aid}>
								<option value="">Non précisée</option>
								{#each AID_ORDER as aid (aid)}
									<option value={aid}>{AID_LABELS[aid]}</option>
								{/each}
							</select>
						</div>
					{/if}
					{#if conditions.includes('stops')}
						<div>
							<label for="assessment-stops">Nombre d’arrêts</label>
							<input
								id="assessment-stops"
								inputmode="numeric"
								autocomplete="off"
								bind:value={draft.stops}
								aria-invalid={!!errorFor('stops')}
								aria-describedby="assessment-stops-error"
							/>
							<FieldError id="assessment-stops-error" message={errorFor('stops')} />
						</div>
					{/if}
					{#if conditions.includes('track_m')}
						<div>
							<label for="assessment-trackM">
								Longueur du couloir <span class="muted">(m)</span>
							</label>
							<input
								id="assessment-trackM"
								inputmode="numeric"
								autocomplete="off"
								bind:value={draft.trackM}
								aria-invalid={!!errorFor('trackM')}
								aria-describedby="assessment-trackM-error"
							/>
							<FieldError id="assessment-trackM-error" message={errorFor('trackM')} />
						</div>
					{/if}
					{#if conditions.includes('oxygen_lpm')}
						<div>
							<label for="assessment-oxygen">
								Oxygène pendant le test <span class="muted">(l/min, vide = sans)</span>
							</label>
							<input
								id="assessment-oxygen"
								inputmode="decimal"
								autocomplete="off"
								bind:value={draft.oxygen}
								aria-invalid={!!errorFor('oxygen')}
								aria-describedby="assessment-oxygen-error"
							/>
							<FieldError id="assessment-oxygen-error" message={errorFor('oxygen')} />
						</div>
					{/if}
					{#if conditions.includes('spo2')}
						<div>
							<label for="assessment-spo2">
								SpO2 en fin de test <span class="muted">(%)</span>
							</label>
							<input
								id="assessment-spo2"
								inputmode="numeric"
								autocomplete="off"
								bind:value={draft.spo2}
								aria-invalid={!!errorFor('spo2')}
								aria-describedby="assessment-spo2-error"
							/>
							<FieldError id="assessment-spo2-error" message={errorFor('spo2')} />
						</div>
					{/if}
					{#if conditions.includes('dyspnea')}
						<div>
							<label for="assessment-dyspnea">
								Essoufflement en fin de test <span class="muted">(Borg 0 à 10)</span>
							</label>
							<input
								id="assessment-dyspnea"
								inputmode="numeric"
								autocomplete="off"
								bind:value={draft.dyspnea}
								aria-invalid={!!errorFor('dyspnea')}
								aria-describedby="assessment-dyspnea-error"
							/>
							<FieldError id="assessment-dyspnea-error" message={errorFor('dyspnea')} />
						</div>
					{/if}
				</div>
			</fieldset>
		{/if}
		<div>
			<label for="assessment-note">
				Remarques <span class="muted">(facultatif : douleur, raison d’un arrêt…)</span>
			</label>
			<textarea id="assessment-note" rows="2" maxlength="1000" bind:value={draft.note}></textarea>
		</div>
		<details>
			<summary>Protocole du test</summary>
			<p>{def.protocol}</p>
			<p class="small muted">Source : {def.source} (à valider par un kiné).</p>
		</details>
		<div class="row">
			<button class="btn" type="submit" disabled={busy}>
				{editingId ? 'Enregistrer la modification' : 'Ajouter la mesure'}
			</button>
			{#if editingId}
				<button class="btn btn-secondary" type="button" onclick={cancelEdit}>Annuler</button>
			{/if}
		</div>
		{#if saved}<p class="notice notice-info" role="status">{saved}</p>{/if}
	</form>

	{#if series.length === 0}
		<p class="muted">Aucune mesure pour l’instant.</p>
	{:else if platform.canDownload}
		<p>
			<button class="btn btn-secondary btn-small" type="button" onclick={exportCsv}>
				Exporter les mesures (CSV)
			</button>
		</p>
	{/if}

	{#each series as s (s.test)}
		{@const testDef = ASSESSMENT_TESTS[s.test]}
		<div class="stack series">
			<h3>{testDef.label}</h3>
			<ChartCanvas
				title="Évolution ({testDef.unitLong})"
				summary={seriesSummary(s)}
				config={assessmentChartConfig(s.points, testDef.label, testDef.unit)}
				height={200}
			>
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
						{#each s.points as a (a.id)}
							<tr>
								<td>{formatDay(a.day)}</td>
								<td>{formatAssessmentValue(a.test, a.value)}</td>
								<td>{a.heart_rate ? `${a.heart_rate} bpm` : '—'}</td>
								<td>{a.effort ? `${a.effort}/10` : '—'}</td>
								<td>{conditionsText(a) || '—'}</td>
								<td>{a.note || '—'}</td>
							</tr>
						{/each}
					</tbody>
				</table>
			</ChartCanvas>
			<ul class="entries">
				{#each [...s.points].reverse() as a, i (a.id)}
					{@const changes = conditionChanges(s.points[s.points.length - 2 - i], a)}
					{@const noted = conditionsText(a)}
					<li>
						<span>
							{formatDay(a.day)} : <strong>{formatAssessmentValue(a.test, a.value)}</strong>
							{#if noted}<span class="muted small"> — {noted}</span>{/if}
							{#if changes.length > 0}
								<span class="changed small">
									Conditions différentes de la mesure précédente : {changes.join(' ; ')}.
								</span>
							{/if}
						</span>
						<span class="row">
							<button
								class="btn btn-secondary btn-small"
								type="button"
								aria-label="Modifier la mesure du {formatDay(a.day)}"
								onclick={() => edit(a)}
							>
								Modifier
							</button>
							<button
								class="btn btn-danger btn-small"
								type="button"
								disabled={busy}
								aria-label="Supprimer la mesure du {formatDay(a.day)}"
								onclick={() => remove(a)}
							>
								Supprimer
							</button>
						</span>
					</li>
				{/each}
			</ul>
		</div>
	{/each}
</section>

<style>
	h2,
	h3 {
		margin: 0;
	}

	h3 {
		font-size: 1.1rem;
	}

	.series {
		border-top: 1px solid var(--color-border);
		padding-top: 0.75rem;
	}

	.conditions {
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		padding: 0.75rem;
		margin: 0;
	}

	/* Constat factuel (pas une alerte) : texte sur sa ligne, sans couleur de jugement. */
	.changed {
		display: block;
		font-style: italic;
	}

	.entries {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.entries li {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 0.5rem;
		padding: 0.4rem 0;
		border-top: 1px solid var(--color-border);
	}
</style>
