<!-- Notes privées du kiné sur un patient (jamais visibles par le patient : voir règles d'accès). -->
<script lang="ts">
	import FormNotice from './FormNotice.svelte';
	import { auth } from '#lib/auth.svelte.ts';
	import { formatDateTime } from '#lib/dates.ts';
	import { toFormError } from '#lib/errors.ts';
	import { pb } from '#lib/pocketbase.ts';
	import type { Patient, PatientNote } from '#lib/types.ts';

	let {
		patient,
		notes,
		onchange
	}: { patient: Patient; notes: PatientNote[]; onchange: () => unknown } = $props();

	let draft = $state('');
	let editingId = $state<string | null>(null);
	let editText = $state('');
	let busy = $state(false);
	let error = $state<string | null>(null);

	async function act(action: () => Promise<unknown>) {
		busy = true;
		error = null;
		try {
			await action();
			await onchange();
			return true;
		} catch (err) {
			error = toFormError(err).message;
			return false;
		} finally {
			busy = false;
		}
	}

	async function add(event: SubmitEvent) {
		event.preventDefault();
		const ok = await act(() =>
			pb.collection('patient_notes').create({
				patient: patient.id,
				kine: auth.user?.id,
				text: draft.trim()
			})
		);
		if (ok) draft = '';
	}

	function startEdit(note: PatientNote) {
		editingId = note.id;
		editText = note.text;
	}

	async function saveEdit(note: PatientNote) {
		if (
			await act(() => pb.collection('patient_notes').update(note.id, { text: editText.trim() }))
		) {
			editingId = null;
		}
	}

	function remove(note: PatientNote) {
		if (confirm('Supprimer cette note ?'))
			act(() => pb.collection('patient_notes').delete(note.id));
	}
</script>

<section class="card" aria-labelledby="notes-title">
	<h2 id="notes-title">Notes privées</h2>
	<p class="muted small"><span aria-hidden="true">🔒</span> Visibles par toi seul.</p>
	<FormNotice message={error} />

	<form onsubmit={add}>
		<label for="new-note" class="sr-only">Nouvelle note</label>
		<textarea
			id="new-note"
			rows="3"
			maxlength="10000"
			placeholder="Nouvelle note…"
			bind:value={draft}></textarea>
		<button class="btn btn-small" type="submit" disabled={busy || !draft.trim()}>
			Ajouter la note
		</button>
	</form>

	<ul>
		{#each notes as note (note.id)}
			<li>
				<div class="muted small">
					{formatDateTime(note.created)}{#if note.updated !== note.created}&nbsp;(modifiée){/if}
				</div>
				{#if editingId === note.id}
					<label for="edit-{note.id}" class="sr-only">Modifier la note</label>
					<textarea id="edit-{note.id}" rows="3" bind:value={editText}></textarea>
					<div class="row">
						<button
							class="btn btn-small"
							type="button"
							disabled={busy || !editText.trim()}
							onclick={() => saveEdit(note)}
						>
							Enregistrer
						</button>
						<button
							class="btn btn-secondary btn-small"
							type="button"
							onclick={() => (editingId = null)}
						>
							Annuler
						</button>
					</div>
				{:else}
					<p class="text">{note.text}</p>
					<div class="row">
						<button
							class="btn btn-secondary btn-small"
							type="button"
							onclick={() => startEdit(note)}
						>
							Modifier
						</button>
						<button
							class="btn btn-danger btn-small"
							type="button"
							disabled={busy}
							onclick={() => remove(note)}
						>
							Supprimer
						</button>
					</div>
				{/if}
			</li>
		{:else}
			<li class="muted small">Aucune note.</li>
		{/each}
	</ul>
</section>

<style>
	h2 {
		margin: 0;
	}

	form {
		display: grid;
		gap: 0.5rem;
		margin: 0.75rem 0;
	}

	ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}

	li {
		padding: 0.75rem 0;
		border-top: 1px solid var(--color-border);
	}

	.text {
		white-space: pre-wrap;
		margin: 0.25rem 0 0.5rem;
	}

	li textarea {
		margin: 0.25rem 0 0.5rem;
	}
</style>
