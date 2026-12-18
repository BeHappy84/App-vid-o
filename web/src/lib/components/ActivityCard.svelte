<!--
	« Mon activité » (tâche B6) : le patient note ses minutes de marche (ou vélo, ou autre) en
	un geste (+10, +30, −10), pour aujourd'hui ou hier. Total de la semaine affiché sans
	jugement, avec l'objectif fixé par le kiné s'il y en a un. Fonctionne hors ligne.
-->
<script lang="ts">
	import { radioGroup } from '#lib/radio-group.ts';
	import {
		ACTIVITY_ICONS,
		ACTIVITY_KINDS,
		ACTIVITY_LABELS,
		applyDelta,
		formatMinutes,
		goalText,
		mergeEntries,
		minutesFor,
		shiftDay,
		weekTotal,
		type ActivityEntry,
		type ActivityKind
	} from '#lib/activity.ts';
	import { pendingActivities, saveActivity } from '#lib/activity-api.ts';
	import { localDay } from '#lib/session-flow.ts';
	import { untrack } from 'svelte';

	interface Props {
		userId: string;
		patientId: string;
		/** Lignes du serveur (au moins depuis le lundi de la semaine dernière). */
		entries: ActivityEntry[];
		/** Objectif hebdomadaire du kiné (0 = aucun). */
		goal: number;
	}

	let { userId, patientId, entries, goal }: Props = $props();

	const today = localDay(new Date());
	const yesterday = shiftDay(today, -1);

	let day = $state(today);
	let kind = $state<ActivityKind>('marche');
	let pending = $state<ActivityEntry[]>(untrack(() => pendingActivities(userId)));
	// Valeurs enregistrées pendant cette visite (affichage immédiat, sans recharger la page).
	let saved = $state<ActivityEntry[]>([]);
	let status = $state<string | null>(null);
	let busy = $state(false);

	const merged = $derived(mergeEntries(mergeEntries(entries, saved), pending));
	const current = $derived(minutesFor(merged, day, kind));
	const total = $derived(weekTotal(merged, new Date()));

	async function change(delta: number) {
		if (busy) return;
		const minutes = applyDelta(current, delta);
		if (minutes === current) return;
		busy = true;
		const entry = { day, kind, minutes };
		const result = await saveActivity(userId, patientId, entry);
		pending = pendingActivities(userId);
		if (result === 'saved') {
			saved = [...saved.filter((e) => !(e.day === day && e.kind === kind)), entry];
			status = `Enregistré : ${ACTIVITY_LABELS[kind].toLowerCase()} ${day === today ? 'aujourd’hui' : 'hier'}, ${formatMinutes(minutes)}.`;
		} else if (result === 'queued') {
			status = 'Pas de réseau : c’est gardé sur ton téléphone et ça partira tout seul.';
		} else {
			status = result.refused;
		}
		busy = false;
	}
</script>

<section class="card stack activity" aria-labelledby="activity-title">
	<h2 id="activity-title">Mon activité</h2>

	<p class="week">
		Cette semaine : <strong>{goalText(total, goal)}</strong>
		{#if goal > 0}<span class="muted">(objectif de ton kiné)</span>{/if}
	</p>

	<div class="choice" role="radiogroup" use:radioGroup aria-label="Quel jour ?">
		{#each [{ value: today, label: 'Aujourd’hui' }, { value: yesterday, label: 'Hier' }] as d (d.value)}
			<button
				type="button"
				role="radio"
				aria-checked={day === d.value}
				class:selected={day === d.value}
				onclick={() => (day = d.value)}
			>
				{d.label}
				{#if day === d.value}<span aria-hidden="true">✓</span>{/if}
			</button>
		{/each}
	</div>

	<div class="choice" role="radiogroup" use:radioGroup aria-label="Quelle activité ?">
		{#each ACTIVITY_KINDS as k (k)}
			<button
				type="button"
				role="radio"
				aria-checked={kind === k}
				class:selected={kind === k}
				onclick={() => (kind = k)}
			>
				<span aria-hidden="true">{ACTIVITY_ICONS[k]}</span>
				{ACTIVITY_LABELS[k]}
				{#if kind === k}<span aria-hidden="true">✓</span>{/if}
			</button>
		{/each}
	</div>

	<p class="current" aria-live="polite">
		{ACTIVITY_LABELS[kind]}
		{day === today ? 'aujourd’hui' : 'hier'} : <strong>{formatMinutes(current)}</strong>
	</p>

	<div class="steps">
		<button
			class="btn btn-secondary"
			type="button"
			disabled={busy || current === 0}
			onclick={() => change(-10)}
			aria-label="− 10 min : enlever 10 minutes"
		>
			− 10 min
		</button>
		<button
			class="btn"
			type="button"
			disabled={busy}
			onclick={() => change(10)}
			aria-label="+ 10 min : ajouter 10 minutes"
		>
			+ 10 min
		</button>
		<button
			class="btn"
			type="button"
			disabled={busy}
			onclick={() => change(30)}
			aria-label="+ 30 min : ajouter 30 minutes"
		>
			+ 30 min
		</button>
	</div>

	{#if status}<p class="muted small" role="status">{status}</p>{/if}
	{#if pending.length > 0}
		<p class="small">
			<span aria-hidden="true">📶</span> En attente d’envoi : {pending.length} saisie{pending.length >
			1
				? 's'
				: ''}.
		</p>
	{/if}
</section>

<style>
	.week {
		margin: 0;
		font-size: 1.15rem;
	}

	.choice {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.choice button {
		flex: 1 1 auto;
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

	.current {
		margin: 0;
		font-size: 1.2rem;
	}

	.steps {
		display: grid;
		/* 3 colonnes ; avec un texte très agrandi, les boutons passent les uns sous les autres. */
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 6.5rem), 1fr));
		gap: 0.5rem;
	}

	.steps .btn {
		min-height: 56px;
		padding-inline: 0.25rem;
		font-size: 1.1rem;
	}
</style>
