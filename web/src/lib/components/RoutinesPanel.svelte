<!--
	Routines d'étirement d'un patient (D17), sur sa fiche : le KINÉ choisit une routine de la
	bibliothèque, ajoute un mot s'il veut, et la rend disponible ; le patient ne voit que ces
	routines-là (« Mes étirements »). Retirer = le patient ne la voit plus. Rien n'est proposé
	automatiquement (règle 3).
-->
<script lang="ts">
	import FormNotice from './FormNotice.svelte';
	import { toFormError } from '#lib/errors.ts';
	import { pb } from '#lib/pocketbase.ts';
	import {
		routineFromTemplate,
		routineItemSummary,
		routineMinutes
	} from '#lib/stretch-routines.ts';
	import type { Exercise, Patient, PatientRoutine, ProgramTemplate } from '#lib/types.ts';

	interface Props {
		patient: Patient;
		routines: PatientRoutine[];
		/** Routines de la bibliothèque (modèles « souplesse »). */
		templates: Pick<ProgramTemplate, 'id' | 'title' | 'items'>[];
		exercises: Pick<Exercise, 'id' | 'slug' | 'title'>[];
		/** Routine choisie depuis la bibliothèque (lien « Choisir » d'une routine). */
		preselected?: string;
		onchange: () => unknown;
	}

	let { patient, routines, templates, exercises, preselected = '', onchange }: Props = $props();

	const given = $derived(new Set(routines.map((r) => r.template).filter(Boolean)));
	const available = $derived(templates.filter((t) => !given.has(t.id)));
	const titles = $derived(new Map(exercises.map((e) => [e.id, e.title])));

	let templateId = $state('');
	let note = $state('');
	let busy = $state(false);
	let error = $state<string | null>(null);
	let done = $state<string | null>(null);

	// Venue d'une routine de la bibliothèque : déjà choisie dans la liste (le kiné confirme).
	$effect(() => {
		if (preselected && available.some((t) => t.id === preselected)) templateId = preselected;
	});

	const chosen = $derived(available.find((t) => t.id === templateId) ?? null);
	const copy = $derived(chosen ? routineFromTemplate(chosen, exercises) : null);

	async function give(event: SubmitEvent) {
		event.preventDefault();
		if (!chosen || !copy || copy.items.length === 0) return;
		busy = true;
		error = null;
		done = null;
		try {
			await pb.collection('patient_routines').create({
				patient: patient.id,
				template: chosen.id,
				title: copy.title,
				note: note.trim(),
				items: copy.items
			});
			done = `« ${copy.title} » est maintenant disponible pour ${patient.first_name}.`;
			templateId = '';
			note = '';
			await onchange();
		} catch (err) {
			error = toFormError(err).message;
		} finally {
			busy = false;
		}
	}

	async function remove(r: PatientRoutine) {
		if (!confirm(`Retirer « ${r.title} » ? ${patient.first_name} ne la verra plus.`)) return;
		busy = true;
		error = null;
		done = null;
		try {
			await pb.collection('patient_routines').delete(r.id);
			done = `« ${r.title} » est retirée.`;
			await onchange();
		} catch (err) {
			error = toFormError(err).message;
		} finally {
			busy = false;
		}
	}
</script>

<section class="card stack" aria-labelledby="routines-title">
	<h2 id="routines-title">Routines d'étirement</h2>
	<p class="muted small">
		{patient.first_name} voit ces routines dans son espace (« Mes étirements ») et les suit quand il veut.
		Il ne voit que celles que tu rends disponibles ici.
		<a href="/kine/etirements">Voir toutes les routines</a>
	</p>
	<FormNotice message={error} />
	<p class="small" role="status">{done ?? ''}</p>

	{#if routines.length === 0}
		<p class="empty">Aucune routine disponible pour {patient.first_name}.</p>
	{:else}
		<ul class="routines">
			{#each routines as r (r.id)}
				<li>
					<div class="head">
						<strong>{r.title}</strong>
						<span class="muted small">
							{r.items.length} exercices · environ {routineMinutes(r.items)} min
						</span>
					</div>
					{#if r.note}<p class="small">Ton mot : « {r.note} »</p>{/if}
					<details>
						<summary>Exercices</summary>
						<ol class="small">
							{#each r.items as it, i (i)}
								<li>{titles.get(it.exercise) ?? 'Fiche'} — {routineItemSummary(it)}</li>
							{/each}
						</ol>
					</details>
					<button
						class="btn btn-secondary btn-small"
						type="button"
						disabled={busy}
						onclick={() => remove(r)}
					>
						Retirer<span class="sr-only"> « {r.title} »</span>
					</button>
				</li>
			{/each}
		</ul>
	{/if}

	{#if available.length > 0}
		<form class="stack give" onsubmit={give}>
			<h3>Rendre une routine disponible</h3>
			<div>
				<label for="routine-choice">Routine</label>
				<select id="routine-choice" bind:value={templateId} required>
					<option value="" disabled>Choisir une routine…</option>
					{#each available as t (t.id)}<option value={t.id}>{t.title}</option>{/each}
				</select>
			</div>
			{#if copy}
				<p class="small muted">
					{copy.items.length} exercices · environ {routineMinutes(copy.items)} min
				</p>
				{#if copy.unknown.length}
					<p class="notice notice-warn small">
						Fiches absentes de la bibliothèque, non reprises : {copy.unknown.join(', ')}.
					</p>
				{/if}
			{/if}
			<div>
				<label for="routine-note">Ton mot pour {patient.first_name} (facultatif)</label>
				<textarea
					id="routine-note"
					rows="2"
					maxlength="300"
					placeholder="Ex. : après ta marche, quand les muscles sont chauds."
					bind:value={note}></textarea>
			</div>
			<button class="btn" type="submit" disabled={busy || !copy || copy.items.length === 0}>
				Rendre disponible
			</button>
		</form>
	{:else if templates.length > 0}
		<p class="muted small">Toutes les routines de la bibliothèque sont déjà disponibles.</p>
	{/if}
</section>

<style>
	h2,
	h3,
	p {
		margin: 0;
	}

	h3 {
		font-size: 1.05rem;
	}

	.routines {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.75rem;
	}

	.routines > li {
		display: grid;
		gap: 0.4rem;
		padding: 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
	}

	.routines button {
		justify-self: start;
	}

	.head {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.75rem;
		align-items: baseline;
	}

	/* Flèche visible : on voit que la rubrique s'ouvre (pas seulement au survol). */
	summary::before {
		content: '▸';
		margin-right: 0.5rem;
	}

	details[open] > summary::before {
		content: '▾';
	}

	summary {
		min-height: var(--tap-min);
		display: flex;
		align-items: center;
		cursor: pointer;
	}

	ol {
		margin: 0;
		padding-left: 1.25rem;
	}

	.give {
		border-top: 1px solid var(--color-border);
		padding-top: 0.75rem;
	}

	.give button {
		justify-self: start;
	}
</style>
