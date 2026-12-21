<!--
	Paliers de progression (tâche B7), fiche patient côté kiné : le kiné prépare d'avance les
	changements de dosage d'un exercice ; le jour venu, l'app le lui rappelle et c'est LUI qui
	applique le palier d'un geste (règle 3 : jamais de bascule automatique). Le patient ne voit
	que le dosage en cours.
-->
<script lang="ts">
	import Badge from './Badge.svelte';
	import FieldError from './FieldError.svelte';
	import FormNotice from './FormNotice.svelte';
	import { shiftDay } from '#lib/activity.ts';
	import { formatDate, formatDay, pbToDay } from '#lib/dates.ts';
	import { toFormError } from '#lib/errors.ts';
	import { localDay } from '#lib/session-flow.ts';
	import {
		dosageBefore,
		dosageChanges,
		dosageOf,
		dosageSummary,
		programWeek,
		stageStatus,
		validateStage,
		type StageDraft,
		type StageField,
		type StageStatus
	} from '#lib/stages.ts';
	import { applyStage, deleteStage, saveStage } from '#lib/stages-api.ts';
	import { isIntervalItem } from '#lib/intervals.ts';
	import type { ItemStage, Program, ProgramItem } from '#lib/types.ts';

	let {
		program,
		items,
		stages,
		onchange
	}: {
		program: Program;
		items: ProgramItem[];
		stages: ItemStage[];
		onchange: () => unknown;
	} = $props();

	const today = localDay(new Date());
	const startDay = $derived(pbToDay(program.start_date));
	const itemById = $derived(new Map(items.map((i) => [i.id, i])));
	const titleOf = (itemId: string) =>
		itemById.get(itemId)?.expand?.exercise?.title ?? 'Exercice retiré du programme';

	const STATUS: Record<StageStatus, { label: string; tone: 'warn' | 'info' | 'ok' }> = {
		due: { label: 'Prêt à appliquer', tone: 'warn' },
		planned: { label: 'Prévu', tone: 'info' },
		applied: { label: 'Appliqué', tone: 'ok' }
	};

	const open = $derived(
		stages
			.filter((s) => stageStatus(s, today) !== 'applied')
			.sort((a, b) => a.due_day.localeCompare(b.due_day))
	);
	const applied = $derived(
		stages
			.filter((s) => stageStatus(s, today) === 'applied')
			.sort((a, b) => b.applied_at.localeCompare(a.applied_at))
	);
	const dueCount = $derived(open.filter((s) => stageStatus(s, today) === 'due').length);

	// ---------- Formulaire ----------
	const blank = (): StageDraft => ({
		item: '',
		due_day: shiftDay(today, 14),
		note: '',
		sets: 1,
		reps: 0,
		hold_seconds: 0,
		rest_seconds: 0,
		load: '',
		work_seconds: 0,
		warmup_minutes: 0,
		cooldown_minutes: 0
	});

	let draft = $state<StageDraft>(blank());
	let editingId = $state<string | null>(null);
	let formOpen = $state(false);
	let fieldError = $state<{ field: StageField; message: string } | null>(null);
	let error = $state<string | null>(null);
	let saved = $state<string | null>(null);
	let busy = $state(false);

	const errorFor = (field: StageField) =>
		fieldError?.field === field ? fieldError.message : undefined;
	const currentOf = (itemId: string) => {
		const item = itemById.get(itemId);
		return item ? dosageOf(item) : null;
	};
	const draftWeek = $derived(programWeek(startDay, draft.due_day));
	// Le palier suit la nature de l'exercice choisi (fractionné ou ordinaire).
	const draftInterval = $derived(isIntervalItem(currentOf(draft.item) ?? {}));
	type NumField =
		| 'sets'
		| 'reps'
		| 'hold_seconds'
		| 'rest_seconds'
		| 'work_seconds'
		| 'warmup_minutes'
		| 'cooldown_minutes';

	/** Exercice choisi : on part du dernier palier prévu pour lui, sinon du dosage en cours. */
	function pickItem(itemId: string) {
		const last = open.filter((s) => s.item === itemId).at(-1);
		const base = last ?? itemById.get(itemId);
		draft = {
			...draft,
			item: itemId,
			...(base ? dosageOf(base) : {}),
			due_day: last ? shiftDay(last.due_day, 14) : draft.due_day
		};
	}

	function startNew() {
		editingId = null;
		fieldError = null;
		saved = null;
		draft = blank();
		formOpen = true;
		queueMicrotask(() => document.getElementById('stage-item')?.focus());
	}

	function edit(stage: ItemStage) {
		editingId = stage.id;
		fieldError = null;
		saved = null;
		draft = { item: stage.item, due_day: stage.due_day, note: stage.note, ...dosageOf(stage) };
		formOpen = true;
		queueMicrotask(() => document.getElementById('stage-due_day')?.focus());
	}

	function cancel() {
		formOpen = false;
		editingId = null;
		fieldError = null;
	}

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		error = null;
		saved = null;
		const toNumber = (v: unknown) => (v === '' || v === null ? 0 : Number(v));
		const checked: StageDraft = {
			...draft,
			sets: toNumber(draft.sets),
			reps: toNumber(draft.reps),
			hold_seconds: toNumber(draft.hold_seconds),
			rest_seconds: toNumber(draft.rest_seconds),
			work_seconds: toNumber(draft.work_seconds),
			warmup_minutes: toNumber(draft.warmup_minutes),
			cooldown_minutes: toNumber(draft.cooldown_minutes)
		};
		// Fractionné : ni répétitions ni maintien (comme dans l'éditeur de programme).
		if (isIntervalItem(checked)) {
			checked.reps = 0;
			checked.hold_seconds = 0;
		}
		const current = currentOf(checked.item);
		const before = current
			? dosageBefore(current, stages, checked.item, checked.due_day, editingId)
			: null;
		const problem = validateStage(checked, before);
		if (problem) {
			fieldError = problem;
			document.getElementById(`stage-${problem.field}`)?.focus();
			return;
		}
		fieldError = null;
		busy = true;
		try {
			await saveStage(editingId, checked);
			saved = `Palier enregistré : ${titleOf(checked.item)}, à partir du ${formatDay(checked.due_day)}.`;
			formOpen = false;
			editingId = null;
			draft = blank();
			await onchange();
		} catch (err) {
			error = toFormError(err).message;
		} finally {
			busy = false;
		}
	}

	async function apply(stage: ItemStage) {
		const item = itemById.get(stage.item);
		if (!item) return;
		const early = stageStatus(stage, today) === 'planned' ? ' (avant la date prévue)' : '';
		const ok = confirm(
			`Appliquer ce palier${early} à « ${titleOf(stage.item)} » ?\n` +
				`${dosageSummary(item)}\n→ ${dosageSummary(stage)}\n` +
				'Le patient verra le nouveau dosage dès sa prochaine séance.'
		);
		if (!ok) return;
		error = null;
		saved = null;
		try {
			await applyStage(item, stage);
			saved = `Palier appliqué : ${titleOf(stage.item)} — ${dosageSummary(stage)}.`;
			await onchange();
		} catch (err) {
			error = toFormError(err).message;
		}
	}

	async function remove(stage: ItemStage) {
		if (!confirm(`Supprimer le palier du ${formatDay(stage.due_day)} (${titleOf(stage.item)}) ?`)) {
			return;
		}
		error = null;
		try {
			await deleteStage(stage.id);
			if (editingId === stage.id) cancel();
			await onchange();
		} catch (err) {
			error = toFormError(err).message;
		}
	}
</script>

<section class="card stack" aria-labelledby="stages-title">
	<div class="head">
		<h2 id="stages-title">Paliers de progression</h2>
		{#if dueCount > 0}<Badge tone="warn">{dueCount} prêt{dueCount > 1 ? 's' : ''}</Badge>{/if}
	</div>
	<p class="muted small">
		Prépare d’avance les changements de dosage (« semaines 3-4 : 3 × 12 »). Le jour venu, l’app te
		le rappelle ici et sur le tableau de bord ; c’est toi qui appliques le palier. Rien ne change
		pour le patient avant.
	</p>

	<FormNotice message={error} />
	{#if saved}<p class="notice notice-info" role="status">{saved}</p>{/if}

	{#if open.length === 0}
		<p class="muted">Aucun palier prévu.</p>
	{:else}
		<ul class="stages">
			{#each open as stage (stage.id)}
				{@const status = stageStatus(stage, today)}
				{@const current = currentOf(stage.item)}
				{@const week = programWeek(startDay, stage.due_day)}
				<li class:due={status === 'due'}>
					<div class="line">
						<Badge tone={STATUS[status].tone}>
							{#if status === 'due'}<span aria-hidden="true">⏰</span>{/if}
							{STATUS[status].label}
						</Badge>
						<strong>{titleOf(stage.item)}</strong>
					</div>
					<p class="small">
						À partir du {formatDay(stage.due_day)}{#if week > 0}&nbsp;(semaine {week} du programme){/if}
					</p>
					{#if current}
						<ul class="changes" aria-label="Changements">
							{#each dosageChanges(current, stage) as c (c.label)}
								<li>
									{c.label} : {c.from} <span aria-hidden="true">→</span><span class="sr-only">
										devient
									</span>
									<strong>{c.to}</strong>
								</li>
							{:else}
								<li>Même dosage qu’aujourd’hui (déjà appliqué à la main ?)</li>
							{/each}
						</ul>
					{/if}
					{#if stage.note}<p class="small">Note : {stage.note}</p>{/if}
					<div class="row">
						{#if current}
							<button
								class="btn btn-small"
								class:btn-secondary={status !== 'due'}
								type="button"
								onclick={() => apply(stage)}
							>
								{status === 'due' ? 'Appliquer' : 'Appliquer maintenant'}
							</button>
						{/if}
						<button class="btn btn-secondary btn-small" type="button" onclick={() => edit(stage)}>
							Modifier
						</button>
						<button class="btn btn-danger btn-small" type="button" onclick={() => remove(stage)}>
							Supprimer
						</button>
					</div>
				</li>
			{/each}
		</ul>
	{/if}

	{#if applied.length > 0}
		<details>
			<summary>Paliers déjà appliqués ({applied.length})</summary>
			<ul class="history">
				{#each applied as stage (stage.id)}
					<li>
						<strong>{titleOf(stage.item)}</strong> — appliqué le {formatDate(stage.applied_at)} :
						{stage.previous ? dosageSummary(stage.previous) : '?'}
						<span aria-hidden="true">→</span><span class="sr-only">devenu</span>
						{dosageSummary(stage)}
					</li>
				{/each}
			</ul>
		</details>
	{/if}

	{#if formOpen}
		<form class="stack form" onsubmit={submit} novalidate>
			<h3>{editingId ? 'Modifier le palier' : 'Nouveau palier'}</h3>
			<div class="form-grid">
				<div>
					<label for="stage-item">Exercice</label>
					<select
						id="stage-item"
						value={draft.item}
						disabled={editingId !== null}
						onchange={(e) => pickItem(e.currentTarget.value)}
						aria-invalid={!!errorFor('item')}
						aria-describedby="stage-item-error"
					>
						<option value="" disabled>Choisir…</option>
						{#each items as item (item.id)}
							<option value={item.id}>{item.expand?.exercise?.title ?? 'Exercice'}</option>
						{/each}
					</select>
					<FieldError id="stage-item-error" message={errorFor('item')} />
					{#if draft.item && currentOf(draft.item)}
						<p class="small muted">Aujourd’hui : {dosageSummary(currentOf(draft.item)!)}</p>
					{/if}
				</div>
				<div>
					<label for="stage-due_day">À partir du</label>
					<input
						id="stage-due_day"
						type="date"
						bind:value={draft.due_day}
						aria-invalid={!!errorFor('due_day')}
						aria-describedby="stage-due_day-error stage-week"
					/>
					<FieldError id="stage-due_day-error" message={errorFor('due_day')} />
					<p id="stage-week" class="small muted">
						{draftWeek > 0 ? `Semaine ${draftWeek} du programme` : ''}
					</p>
				</div>
			</div>
			{#snippet num(field: NumField, label: string, min: number, max: number, hint = '')}
				<div>
					<label for="stage-{field}">
						{label}{#if hint}&nbsp;<span class="muted">({hint})</span>{/if}
					</label>
					<input
						id="stage-{field}"
						type="number"
						{min}
						{max}
						inputmode="numeric"
						bind:value={draft[field]}
						aria-invalid={!!errorFor(field)}
						aria-describedby="stage-{field}-error"
					/>
					<FieldError id="stage-{field}-error" message={errorFor(field)} />
				</div>
			{/snippet}
			<div class="form-grid">
				{#if draftInterval}
					<!-- Fractionné (D15) : mêmes durées que dans l'éditeur de programme. -->
					{@render num('sets', 'Intervalles', 1, 20)}
					{@render num('work_seconds', 'Actif (s)', 10, 3600, 'ex. 180 = 3 min')}
					{@render num('rest_seconds', 'Récupération (s)', 0, 600)}
					{@render num('warmup_minutes', 'Échauffement (min)', 0, 60)}
					{@render num('cooldown_minutes', 'Retour au calme (min)', 0, 60)}
				{:else}
					{@render num('sets', 'Séries', 1, 20)}
					{@render num('reps', 'Répétitions', 0, 200, '0 = aucune')}
					{@render num('hold_seconds', 'Maintien (s)', 0, 600, '0 = aucun')}
					{@render num('rest_seconds', 'Repos entre séries (s)', 0, 600)}
				{/if}
				<div>
					<label for="stage-load">Charge <span class="muted">(facultatif)</span></label>
					<input id="stage-load" maxlength="100" autocomplete="off" bind:value={draft.load} />
				</div>
			</div>
			<div>
				<label for="stage-note">Note pour toi <span class="muted">(facultatif)</span></label>
				<input id="stage-note" maxlength="300" autocomplete="off" bind:value={draft.note} />
			</div>
			<div class="row">
				<button class="btn" type="submit" disabled={busy}>Enregistrer le palier</button>
				<button class="btn btn-secondary" type="button" onclick={cancel}>Annuler</button>
			</div>
		</form>
	{:else if items.length > 0}
		<p>
			<button class="btn btn-secondary" type="button" onclick={startNew}>
				+ Prévoir un palier
			</button>
		</p>
	{/if}
</section>

<style>
	.head {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		flex-wrap: wrap;
	}

	.head h2 {
		margin: 0;
	}

	.stages,
	.history {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.75rem;
	}

	.stages > li {
		padding: 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: 10px;
	}

	/* Prêt : bord épais + pastille texte « Prêt à appliquer » (pas seulement la couleur). */
	.stages > li.due {
		border: 2px solid var(--color-warn-line);
		background: var(--color-warn-soft);
	}

	.line {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
	}

	.changes {
		margin: 0.25rem 0;
		padding-left: 1.2rem;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 0.5rem;
	}

	.form {
		border-top: 1px solid var(--color-border);
		padding-top: 1rem;
	}

	details summary {
		cursor: pointer;
		min-height: 40px;
		display: flex;
		align-items: center;
		font-weight: 600;
	}
</style>
