<!--
	Accueil patient : la séance du jour, le compteur de la semaine, un gros bouton « Commencer ».
-->
<script lang="ts">
	import { invalidate } from '$app/navigation';
	import { onMount } from 'svelte';
	import { parsePbDate } from '#lib/dates.ts';
	import { SIDE_LABELS } from '#lib/labels.ts';
	import { platform } from '#lib/platform.ts';
	import { formatDosage } from '#lib/program-items.ts';
	import { restoreDraft, sessionItems, sessionsThisWeek } from '#lib/session-flow.ts';
	import { draftKey, flushPending, pendingSessions } from '#lib/session-send.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const firstName = $derived(data.patient?.first_name || data.user.name);
	const activeItems = $derived(sessionItems(data.items));
	const pausedItems = $derived(data.items.filter((i) => i.status === 'en_pause'));
	const target = $derived(data.program?.sessions_per_week ?? 0);
	const doneThisWeek = $derived(
		sessionsThisWeek(
			data.sessions.map((s) => parsePbDate(s.performed_at)).filter((d): d is Date => d !== null),
			new Date()
		)
	);
	const hasDraft = $derived(
		data.program !== null &&
			restoreDraft(platform.storage.get(draftKey(data.user.id)), {
				userId: data.user.id,
				programId: data.program.id,
				items: data.items,
				now: new Date()
			}) !== null
	);

	let pending = $state(0);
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
			ton téléphone aura du réseau.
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
	{:else}
		<section class="card week" aria-labelledby="week-title">
			<h2 id="week-title">Cette semaine</h2>
			<p class="count">
				<strong>{doneThisWeek}</strong> / {target} séance{target > 1 ? 's' : ''}
			</p>
			<div
				class="bar"
				role="progressbar"
				aria-valuemin={0}
				aria-valuemax={target}
				aria-valuenow={Math.min(doneThisWeek, target)}
				aria-label="Séances faites cette semaine"
			>
				<span style:width={`${target ? Math.min(100, (doneThisWeek / target) * 100) : 0}%`}></span>
			</div>
		</section>

		<section class="card stack" aria-labelledby="today-title">
			<h2 id="today-title">Ma séance du jour</h2>
			{#if data.program.title}<p class="muted">{data.program.title}</p>{/if}

			{#if activeItems.length === 0}
				<p>Aucun exercice à faire pour le moment.</p>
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
	{/if}
</div>

<style>
	.home h1 {
		font-size: 1.6rem;
	}

	.count {
		font-size: 1.3rem;
		margin: 0.25rem 0 0.5rem;
	}

	.count strong {
		font-size: 2rem;
	}

	.bar {
		height: 14px;
		border-radius: var(--radius);
		background: var(--color-surface-alt);
		overflow: hidden;
		border: 1px solid var(--color-border);
	}

	.bar span {
		display: block;
		height: 100%;
		background: var(--color-ok);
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
		font-size: 1.3rem;
	}

	.paused {
		border-top: 1px solid var(--color-border);
		padding-top: 0.75rem;
	}

	.paused h3 {
		font-size: 1rem;
		margin: 0 0 0.25rem;
	}

	.paused ul {
		list-style: none;
		margin: 0;
		padding: 0;
	}
</style>
