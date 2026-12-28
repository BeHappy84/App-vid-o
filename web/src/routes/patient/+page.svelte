<!--
	Accueil patient : la séance du jour, le compteur de la semaine, un gros bouton « Commencer »,
	puis « Ma régularité » (série de semaines et badges, masquable — tâche B9).
-->
<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { onMount, untrack } from 'svelte';
	import ActivityCard from '#lib/components/ActivityCard.svelte';
	import RewardsCard from '#lib/components/RewardsCard.svelte';
	import WeekGauge from '#lib/components/WeekGauge.svelte';
	import { SIDE_LABELS } from '#lib/labels.ts';
	import { platform } from '#lib/platform.ts';
	import { reminderSync } from '#lib/reminder-sync.ts';
	import { formatDosage } from '#lib/program-items.ts';
	import { routineMinutes, routineShortTitle } from '#lib/stretch-routines.ts';
	import { isPausedOn, patientPauseMessage, programPause } from '#lib/program-pause.ts';
	import { rewardsHidden, setRewardsHidden } from '#lib/reward-prefs.ts';
	import { idleReminder, idleReminderText } from '#lib/idle-reminder.ts';
	import { hideIdleReminder, idleReminderHidden } from '#lib/idle-reminder-prefs.ts';
	import { summarizeApp } from '#lib/rewards.ts';
	import { restoreDraft, sessionItems } from '#lib/session-flow.ts';
	import { draftKey, flushPending, localDoneDates, pendingSessions } from '#lib/session-send.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const firstName = $derived(data.patient?.first_name || data.user.name);
	const activeItems = $derived(sessionItems(data.items));
	const pausedItems = $derived(data.items.filter((i) => i.status === 'en_pause'));
	// Pause datée décidée par le kiné (B10) : message, et pas de bouton « Commencer » pendant.
	const pause = $derived(data.program ? programPause(data.program) : null);
	const pauseMessage = $derived(patientPauseMessage(pause, new Date()));
	const pausedNow = $derived(isPausedOn(pause, new Date()));
	let pending = $state(0);
	let hideRewards = $state(untrack(() => rewardsHidden(data.user.id)));

	// Séances du programme actif (serveur + gardées sur le téléphone) → semaine, série, badges.
	// `pending` est lu pour recalculer après un renvoi.
	const rewards = $derived.by(() => {
		void pending;
		return data.program
			? summarizeApp({
					program: data.program,
					items: data.items,
					sessions: data.sessions,
					sessionItems: data.sessionItems,
					pending: pendingSessions(data.user.id),
					localDoneAt: localDoneDates(data.user.id),
					now: new Date()
				})
			: null;
	});

	// Rappel « pas de séance depuis X jours » (idée 3) : seuil du kiné, message neutre,
	// masquable jusqu'à la prochaine séance. `pending` : recalculé après un renvoi.
	let hiddenIdleKey = $state<string | null>(null);
	const idle = $derived.by(() => {
		void pending;
		if (!data.program) return null;
		const r = idleReminder({
			program: data.program,
			sessions: data.sessions,
			pendingCount: pendingSessions(data.user.id).length,
			now: new Date()
		});
		if (!r || r.key === hiddenIdleKey || idleReminderHidden(data.user.id, r.key)) return null;
		return { reminder: r, text: idleReminderText(r) };
	});

	function hideIdle(key: string) {
		hideIdleReminder(data.user.id, key);
		hiddenIdleKey = key;
	}

	function toggleRewards(hidden: boolean) {
		hideRewards = hidden;
		setRewardsHidden(data.user.id, hidden);
	}
	const hasDraft = $derived(
		data.program !== null &&
			restoreDraft(platform.storage.get(draftKey(data.user.id)), {
				userId: data.user.id,
				programId: data.program.id,
				items: data.items,
				now: new Date()
			}) !== null
	);

	let flushNotice = $state<string | null>(null);

	async function retryPending() {
		if (pendingSessions(data.user.id).length === 0) {
			pending = 0;
			return;
		}
		const result = await flushPending(data.user.id);
		pending = result.remaining;
		const parts: string[] = [];
		if (result.sent > 0) {
			parts.push(
				result.sent > 1
					? `${result.sent} séances gardées sur ton téléphone ont bien été envoyées.`
					: 'Ta séance gardée sur ton téléphone a bien été envoyée.'
			);
		}
		if (result.needsLogin) {
			parts.push(
				'Ta connexion a expiré : déconnecte-toi puis reconnecte-toi pour envoyer tes séances.'
			);
		}
		if (result.refused > 0) {
			parts.push(
				'Une séance n’a pas pu être enregistrée (programme modifié entre-temps). ' +
					'Parles-en avec ton kiné.'
			);
		}
		flushNotice = parts.length ? parts.join(' ') : null;
		if (result.sent > 0) await invalidate('app:patient-home');
	}

	onMount(() => {
		// Rappels du téléphone (A11) : silence pendant la pause datée décidée par le kiné.
		if (reminderSync.available) {
			void reminderSync.setPause(pause ? { start: pause.start, end: pause.end } : null);
		}
		void retryPending();
		const onOnline = () => void retryPending();
		window.addEventListener('online', onOnline);
		return () => window.removeEventListener('online', onOnline);
	});
</script>

<svelte:head><title>Mon espace — KinéSuivi</title></svelte:head>

<div class="stack home">
	<h1>Bonjour {firstName} !</h1>

	{#if flushNotice}
		<p class="notice notice-info" role="status">
			<span aria-hidden="true">✓</span>
			{flushNotice}
		</p>
	{/if}
	{#if pending > 0}
		<p class="notice notice-warn" role="status">
			<span aria-hidden="true">📶</span>
			Séances en attente d’envoi : <strong>{pending}</strong>. Elles partiront toutes seules dès que
			la connexion reviendra (réseau ou serveur).
		</p>
	{/if}

	{#if !data.patient}
		<p class="notice notice-error">
			<span aria-hidden="true">⚠️</span> Ton compte n’est relié à aucun dossier patient. Demande à ton
			kiné un nouveau code d’invitation.
		</p>
	{:else if !data.program}
		<div class="empty stack">
			<p><strong>Pas encore de programme.</strong></p>
			<p>
				Ton kiné ne t’a pas encore préparé d’exercices. Reviens après ta prochaine séance avec lui.
			</p>
		</div>
		{@render routinesCard()}
	{:else}
		{#if pauseMessage}
			<section class="card pause-card" aria-labelledby="pause-title">
				<h2 id="pause-title"><span aria-hidden="true">⏸</span> Programme en pause</h2>
				<p>{pauseMessage}</p>
				{#if pause?.note}
					<p class="pause-note"><strong>Le mot de ton kiné :</strong> {pause.note}</p>
				{/if}
				{#if pausedNow}
					<p class="muted">
						Ta série de régularité est gardée pendant la pause. Si tu as un doute, demande à ton
						kiné.
					</p>
				{/if}
			</section>
		{/if}

		{#if idle}
			<section class="card idle-card stack" aria-labelledby="idle-title">
				<h2 id="idle-title"><span aria-hidden="true">🗓</span> {idle.text.title}</h2>
				{#each idle.text.lines as line (line)}<p>{line}</p>{/each}
				<button
					class="btn btn-secondary btn-small"
					type="button"
					onclick={() => hideIdle(idle.reminder.key)}
				>
					Masquer ce rappel
				</button>
			</section>
		{/if}

		<WeekGauge week={rewards?.thisWeek ?? null} />

		<section class="card stack" aria-labelledby="today-title">
			<h2 id="today-title">Ma séance du jour</h2>
			{#if data.program.title}<p class="muted">{data.program.title}</p>{/if}

			{#if activeItems.length === 0}
				<p>Aucun exercice à faire pour le moment.</p>
			{:else if pausedNow}
				<p>Pas de séance pendant la pause. Tes exercices t’attendent pour la reprise.</p>
			{:else}
				<ol class="exercises">
					{#each activeItems as item (item.id)}
						<li>
							<strong>{item.expand?.exercise?.title ?? 'Exercice'}</strong>
							<span class="muted">
								{formatDosage(item)}{item.side === 'gauche' || item.side === 'droite'
									? ` · ${SIDE_LABELS[item.side].toLowerCase()}`
									: ''}
							</span>
						</li>
					{/each}
				</ol>
				<a class="btn btn-big" href="/patient/seance">
					{hasDraft ? 'Reprendre ma séance' : 'Commencer'}
				</a>
				{#if hasDraft}
					<p class="muted small">
						Tu avais commencé une séance aujourd’hui : tu reprends où tu en étais.
					</p>
				{/if}
			{/if}

			{#if pausedItems.length > 0}
				<div class="paused">
					<h3>En pause</h3>
					<ul>
						{#each pausedItems as item (item.id)}
							<li>
								<span aria-hidden="true">⏸</span>
								{item.expand?.exercise?.title ?? 'Exercice'} — en pause, demande à ton kiné.
							</li>
						{/each}
					</ul>
				</div>
			{/if}
		</section>

		{#if data.patient}
			<ActivityCard
				userId={data.user.id}
				patientId={data.patient.id}
				entries={data.activities}
				goal={data.program.activity_goal_minutes ?? 0}
			/>
		{/if}

		{@render routinesCard()}

		{#if rewards && !hideRewards}
			<RewardsCard summary={rewards} onhide={() => toggleRewards(true)} />
		{:else if rewards}
			<button class="btn btn-secondary" type="button" onclick={() => toggleRewards(false)}>
				Afficher ma régularité et mes badges
			</button>
		{/if}
	{/if}
</div>

<!-- Étirements (D17) : seulement les routines que le kiné a rendues disponibles. -->
{#snippet routinesCard()}
	{#if data.routines.length > 0}
		<section class="card stack" aria-labelledby="routines-title">
			<h2 id="routines-title"><span aria-hidden="true">🧘</span> Mes étirements</h2>
			<p class="muted">Des routines choisies par ton kiné, à faire quand tu veux.</p>
			<ul class="routines">
				{#each data.routines as r (r.id)}
					<li>
						<a class="routine-link" href="/patient/etirements/{r.id}">
							<span>
								<strong>{routineShortTitle(r.title)}</strong>
								<span class="muted d-block">
									{r.items.length} exercices · environ {routineMinutes(r.items)} min
								</span>
							</span>
							<span aria-hidden="true">→</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
{/snippet}

<style>
	.pause-card {
		border-left: 6px solid var(--color-warn);
	}

	.pause-card h2 {
		margin-top: 0;
	}

	.idle-card {
		border-left: 6px solid var(--color-primary-line);
	}

	.idle-card h2 {
		margin-top: 0;
	}

	.idle-card button {
		align-self: flex-start;
	}

	.pause-note {
		margin-bottom: 0;
	}

	.home h1 {
		font-size: 1.6rem;
	}

	.exercises {
		margin: 0;
		padding-left: 1.4rem;
	}

	.exercises li {
		padding: 0.4rem 0;
	}

	.exercises li span {
		display: block;
	}

	.btn-big {
		width: 100%;
		min-height: 64px;
		font-size: min(1.3rem, 9vw); /* texte agrandi : le mot reste entier */
	}

	.paused {
		border-top: 1px solid var(--color-border);
		padding-top: 0.75rem;
	}

	.paused h3 {
		font-size: 1rem;
		margin: 0 0 0.25rem;
	}

	.routines {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}

	.routine-link {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		min-height: 56px;
		padding: 0.6rem 0.9rem;
		border: 2px solid var(--color-primary);
		border-radius: var(--radius);
		color: var(--color-text);
		text-decoration: none;
		font-size: 1.1rem;
	}

	.routine-link:hover strong {
		text-decoration: underline;
	}

	.d-block {
		display: block;
		font-size: 0.95rem;
	}

	.paused ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
</style>
