<!--
	Rappels de séance (app native seulement) : le patient choisit l'heure et les jours.
	Tout reste sur son téléphone ; rien ne change dans le programme, que seul le kiné décide.
-->
<script lang="ts">
	import FormNotice from '#lib/components/FormNotice.svelte';
	import { reminderSync, type SaveResult } from '#lib/reminder-sync.ts';
	import {
		ALL_DAYS,
		DAY_LABELS,
		describeReminders,
		pauseReminderNote,
		type IsoWeekday,
		type ReminderSettings
	} from '#lib/reminders.ts';

	const initial = reminderSync.load();
	// Pause datée du kiné connue du téléphone (A11) : expliquer le silence des rappels.
	const pauseNote = pauseReminderNote(reminderSync.pause(), new Date());
	let enabled = $state(initial.enabled);
	let time = $state(initial.time);
	let days = $state<IsoWeekday[]>([...initial.days]);
	let saved = $state<ReminderSettings>(initial);

	let busy = $state(false);
	let error = $state<string | null>(null);
	let info = $state<string | null>(null);

	const DENIED =
		'Les notifications sont bloquées pour KinéSuivi. Autorise-les dans les réglages de ton ' +
		'téléphone (Applications › KinéSuivi › Notifications), puis réessaie.';
	const FAILED = 'Les rappels n’ont pas pu être programmés. Réessaie dans un moment.';

	function messageFor(result: Exclude<SaveResult, { status: 'saved' }>): string {
		switch (result.status) {
			case 'invalid':
				return result.message;
			case 'denied':
				return DENIED;
			case 'unavailable':
				return 'Les rappels ne sont pas disponibles sur cet appareil.';
			default:
				return FAILED;
		}
	}

	async function save(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		error = info = null;
		const result = await reminderSync.save({ enabled, time, days });
		busy = false;
		if (result.status !== 'saved') {
			error = messageFor(result);
			return;
		}
		saved = result.settings;
		info = result.settings.enabled
			? `C’est noté : ${describeReminders(result.settings).toLowerCase()}.`
			: 'Rappels désactivés.';
	}

	async function test() {
		busy = true;
		error = info = null;
		const result = await reminderSync.test();
		busy = false;
		if (result === 'scheduled') {
			info = 'Un rappel d’essai va arriver dans 10 secondes. Tu peux verrouiller ton téléphone.';
		} else {
			error =
				result === 'denied'
					? DENIED
					: result === 'unavailable'
						? 'Les rappels ne sont pas disponibles sur cet appareil.'
						: FAILED;
		}
	}
</script>

<svelte:head>
	<title>Rappels — KinéSuivi</title>
</svelte:head>

<h1>Rappels de séance</h1>

{#if !reminderSync.available}
	<p class="notice notice-info">
		<span aria-hidden="true">ℹ️</span> Les rappels sont disponibles dans l’application KinéSuivi pour
		Android ou iPhone.
	</p>
{:else}
	<p>
		Ton téléphone te rappelle de faire tes exercices. Ça ne change rien à ton programme : c’est ton
		kiné qui le décide.
	</p>
	<p class="current">
		<span aria-hidden="true">{saved.enabled ? '🔔' : '🔕'}</span>
		<strong>{describeReminders(saved)}</strong>
	</p>

	{#if pauseNote}
		<p class="notice notice-info">
			<span aria-hidden="true">⏸️</span>
			{pauseNote}
		</p>
	{/if}

	<form onsubmit={save} novalidate>
		<label class="switch">
			<input type="checkbox" bind:checked={enabled} />
			<span>Activer les rappels</span>
		</label>

		<fieldset disabled={!enabled}>
			<legend>Quand ?</legend>

			<label for="reminder-time">Heure</label>
			<input id="reminder-time" type="time" bind:value={time} required />

			<fieldset class="days">
				<legend>Jours</legend>
				<div class="day-grid">
					{#each ALL_DAYS as day (day)}
						<label class="day">
							<input type="checkbox" value={day} bind:group={days} />
							<span class="tick" aria-hidden="true">{days.includes(day) ? '✓' : ''}</span>
							{DAY_LABELS[day].long}
						</label>
					{/each}
				</div>
			</fieldset>
		</fieldset>

		<FormNotice message={error} />
		{#if info}
			<p class="notice notice-info" role="status"><span aria-hidden="true">✅</span> {info}</p>
		{/if}

		<div class="actions">
			<button class="btn" type="submit" disabled={busy}>Enregistrer</button>
			<button class="btn btn-secondary" type="button" onclick={test} disabled={busy}>
				Tester un rappel
			</button>
		</div>
	</form>
{/if}

<style>
	.current {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		padding: 0.75rem 1rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		background: var(--color-surface);
	}

	form {
		display: grid;
		gap: 1rem;
	}

	.switch {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		min-height: var(--tap-min);
		font-size: 1.1rem;
	}

	.switch input {
		width: 1.75rem;
		height: 1.75rem;
	}

	fieldset[disabled] {
		opacity: 0.55;
	}

	.days {
		margin-top: 1rem;
		border: 0;
		padding: 0;
	}

	.day-grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 8.5rem), 1fr));
		gap: 0.5rem;
		margin-top: 0.5rem;
	}

	/* Case de jour : grande zone à toucher ; cochée = ✓ + bord épais (pas seulement la couleur). */
	.day {
		position: relative;
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-height: var(--tap-min);
		padding: 0 0.75rem;
		border: var(--border-width) solid var(--color-border-input);
		border-radius: var(--radius);
		background: var(--color-surface);
		font-weight: 600;
	}

	.day input {
		position: absolute;
		opacity: 0;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
	}

	.tick {
		display: inline-grid;
		place-items: center;
		width: 1.5rem;
		height: 1.5rem;
		border: 2px solid var(--color-text-muted);
		border-radius: var(--radius);
		font-weight: 800;
	}

	.day:has(input:checked) {
		border: 3px solid var(--color-primary);
		background: var(--color-primary-soft);
	}

	.day:has(input:focus-visible) {
		outline: 3px solid var(--color-focus);
		outline-offset: 2px;
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
	}
</style>
