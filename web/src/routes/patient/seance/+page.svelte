<!--
	Déroulé de la séance (cahier des charges 7.2) : douleur avant → un exercice par écran → fin
	(douleur après, effort ressenti CR10, durée, ressenti, commentaire) → envoi et encouragement.

	Le brouillon est enregistré sur le téléphone à chaque geste : si l'app se ferme, le patient
	reprend où il en était (le jour même, si le programme n'a pas changé).
-->
<script lang="ts">
	import { radioGroup } from '#lib/radio-group.ts';
	import { keptMessage } from '#lib/send-errors.ts';
	import { goto } from '$app/navigation';
	import { onMount, untrack } from 'svelte';
	import DurationPicker from '#lib/components/DurationPicker.svelte';
	import EffortScale from '#lib/components/EffortScale.svelte';
	import HeartRateField from '#lib/components/HeartRateField.svelte';
	import Spo2Field from '#lib/components/Spo2Field.svelte';
	import SafetyNote from '#lib/components/SafetyNote.svelte';
	import { DYSPNEA_LEVELS } from '#lib/breathing.ts';
	import ExerciseStep from '#lib/components/ExerciseStep.svelte';
	import PainScale from '#lib/components/PainScale.svelte';
	import VoiceGuideToggle from '#lib/components/VoiceGuideToggle.svelte';
	import { parsePbDate } from '#lib/dates.ts';
	import { newRecordId } from '#lib/ids.ts';
	import { FEELING_LABELS } from '#lib/labels.ts';
	import { platform } from '#lib/platform.ts';
	import {
		buildPayload,
		canSubmit,
		encouragement,
		isPainAtThreshold,
		kineWillBeAlerted,
		newDraft,
		nextStep,
		restoreDraft,
		sessionItems,
		sessionsThisWeek,
		type DraftItem,
		withMeasuredDuration,
		type SessionDraft,
		type Step
	} from '#lib/session-flow.ts';
	import { rewardsHidden } from '#lib/reward-prefs.ts';
	import { newlyEarned, summarizeApp, type Badge } from '#lib/rewards.ts';
	import {
		draftKey,
		localDoneDates,
		pendingSessions,
		sendSession,
		type SendResult
	} from '#lib/session-send.ts';
	import { FEELINGS, type Feeling } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	// Données figées pour toute la séance (pas de rechargement en cours de route).
	// `untrack` : on lit volontairement la valeur au chargement, une seule fois.
	const {
		user,
		patient,
		program,
		items: rawItems,
		sessions,
		sessionItems: doneItems
	} = untrack(() => data);
	const items = sessionItems(rawItems);
	const threshold = program.pain_threshold;
	const storageKey = draftKey(user.id);

	const restored = restoreDraft(platform.storage.get(storageKey), {
		userId: user.id,
		programId: program.id,
		items: rawItems,
		now: new Date()
	});
	let draft = $state<SessionDraft>(
		restored ??
			newDraft({
				sessionId: newRecordId(),
				userId: user.id,
				patientId: patient.id,
				programId: program.id,
				items: rawItems,
				now: new Date()
			})
	);
	// Écran où le patient reprend sa séance (message « tu reprends… » affiché une fois).
	const resumedAt = restored?.step.kind === 'exercise' ? restored.step.index : null;

	let sending = $state(false);
	let result = $state<SendResult | null>(null);
	let message = $state('');

	// Sauvegarde du brouillon à chaque changement (tant que la séance n'est pas envoyée).
	$effect(() => {
		const snapshot = JSON.stringify(draft);
		if (!result) platform.storage.set(storageKey, snapshot);
	});

	onMount(() => {
		// Téléphone modeste (A5) : le moteur 3D (le plus gros fichier de l'app) se télécharge
		// pendant que le patient note sa douleur, pas après « Commencer ». Rien de plus.
		if (data.items.some((i) => i.expand?.exercise?.animation)) {
			void import('#lib/viewer/engine.ts').catch(() => undefined);
		}
	});

	onMount(() => {
		// L'écran reste allumé pendant la séance (le patient pose son téléphone).
		let release: (() => void) | null = null;
		let gone = false;
		void platform.keepScreenOn().then((r) => (gone ? r() : (release = r)));
		return () => {
			gone = true;
			release?.();
		};
	});

	// La durée proposée vient-elle de la mesure automatique ? (texte d'aide adapté)
	let measuredDurationShown = $state(false);

	function goTo(step: Step) {
		if (step.kind === 'end' && draft.durationMinutes === null) {
			draft = withMeasuredDuration(draft, new Date());
			measuredDurationShown = draft.durationMinutes !== null;
		}
		draft.step = step;
		window.scrollTo({ top: 0 });
	}

	function updateItem(index: number, value: DraftItem) {
		draft.items[index] = value;
	}

	function quit() {
		// Le brouillon reste : « Reprendre ma séance » sur l'accueil.
		goto('/patient');
	}

	const doneBefore = sessionsThisWeek(
		sessions.map((s) => parsePbDate(s.performed_at)).filter((d): d is Date => d !== null),
		new Date()
	);

	// Badges obtenus grâce à cette séance (affichés après l'envoi, sauf si le patient les masque).
	let newBadges = $state<Badge[]>([]);

	function rewardsWith(extra: ReturnType<typeof buildPayload>[]) {
		return summarizeApp({
			program,
			items: rawItems,
			sessions,
			sessionItems: doneItems,
			pending: [...pendingSessions(user.id), ...extra],
			localDoneAt: localDoneDates(user.id),
			now: new Date()
		});
	}

	async function submit() {
		if (!canSubmit(draft) || sending) return;
		sending = true;
		try {
			const payload = buildPayload(draft);
			const before = rewardsWith([]);
			const sent = await sendSession(user.id, payload);
			result = sent;
			if (sent.kind !== 'refused' && before && !rewardsHidden(user.id)) {
				// La séance n'est pas encore dans `sessions` : on la compte « en attente », datée
				// de maintenant (même calcul que l'accueil après rechargement).
				const after = summarizeApp({
					program,
					items: rawItems,
					sessions,
					sessionItems: doneItems,
					pending: [
						...pendingSessions(user.id).filter((p) => p.session.id !== payload.session.id),
						payload
					],
					localDoneAt: {
						...localDoneDates(user.id),
						[payload.session.id]: new Date().toISOString()
					},
					now: new Date()
				});
				newBadges = after ? newlyEarned(before.badges, after.badges) : [];
			}
			if (sent.kind === 'sent') {
				message = encouragement(doneBefore + 1, program.sessions_per_week);
			}
			// Envoyée, mise en attente ou refusée : le brouillon n'a plus lieu d'être.
			platform.storage.remove(storageKey);
			window.scrollTo({ top: 0 });
		} finally {
			sending = false;
		}
	}

	const FEELING_ICONS: Record<Feeling, string> = { facile: '🙂', adapte: '👍', difficile: '😓' };
	const painAfterHigh = $derived(isPainAtThreshold(draft.painAfter, threshold));
	const alerting = $derived(kineWillBeAlerted(draft, threshold));
	const doneCount = $derived(draft.items.filter((i) => i.outcome === 'done').length);
</script>

<svelte:head><title>Ma séance — KinéSuivi</title></svelte:head>

{#if result}
	<section class="stack result" aria-live="polite">
		{#if result.kind === 'sent'}
			<p class="emoji" aria-hidden="true">🎉</p>
			<h1>Séance envoyée !</h1>
			<p class="big">{message}</p>
			<p>Ton kiné pourra voir ce que tu as fait.</p>
		{:else if result.kind === 'queued'}
			<p class="emoji" aria-hidden="true">📶</p>
			<h1>Séance gardée sur ton téléphone</h1>
			<p class="big">{keptMessage(result.reason)}</p>
		{:else}
			<h1>Séance non enregistrée</h1>
			<p class="notice notice-error" role="alert">
				<span aria-hidden="true">⚠️</span>
				{result.message}
			</p>
		{/if}
		{#if newBadges.length > 0}
			<div class="new-badges notice notice-info" role="status">
				<p><strong>Nouveau badge{newBadges.length > 1 ? 's' : ''} !</strong></p>
				<ul>
					{#each newBadges as badge (badge.id)}
						<li>
							<span aria-hidden="true">{badge.icon}</span>
							<strong>{badge.title}</strong>
						</li>
					{/each}
				</ul>
			</div>
		{/if}
		{#if alerting && result.kind === 'sent'}
			<p class="notice notice-warn" role="status">
				<strong>Ton kiné a été prévenu de ta douleur.</strong> Contacte-le si tu as besoin.
			</p>
		{:else if alerting && result.kind === 'queued'}
			<p class="notice notice-warn" role="status">
				<strong>Ton kiné sera prévenu de ta douleur dès que ta séance partira.</strong> En attendant,
				contacte-le directement.
			</p>
		{:else if alerting}
			<p class="notice notice-warn" role="status">
				<strong>Ton kiné n’a pas pu être prévenu : contacte-le directement.</strong>
			</p>
		{/if}
		<a class="btn btn-big" href="/patient">Retour à l’accueil</a>
	</section>
{:else if draft.step.kind === 'pain_before'}
	<section class="stack">
		<p class="counter">Avant de commencer</p>
		<h1>Comment te sens-tu ?</h1>
		<SafetyNote note={program.safety_note ?? ''} />
		<PainScale bind:value={draft.painBefore} legend="Ta douleur en ce moment" />
		<div><VoiceGuideToggle userId={user.id} /></div>
		<button
			class="btn btn-big"
			type="button"
			disabled={draft.painBefore === null}
			onclick={() => goTo(nextStep(draft, draft.step))}
		>
			Commencer les exercices
		</button>
		{#if draft.painBefore === null}
			<p class="muted small">Choisis un chiffre de 0 à 10 pour continuer.</p>
		{/if}
		<button class="btn btn-secondary" type="button" onclick={quit}>Plus tard</button>
	</section>
{:else if draft.step.kind === 'exercise'}
	{@const index = draft.step.index}
	{#if index === resumedAt}
		<p class="notice notice-info" role="status">Tu reprends ta séance là où tu l’avais laissée.</p>
	{/if}
	<div class="voice"><VoiceGuideToggle userId={user.id} /></div>
	{#key items[index].id}
		<ExerciseStep
			item={items[index]}
			progress={draft.items[index]}
			{index}
			count={items.length}
			painThreshold={threshold}
			autoPause={program.auto_pause_on_pain}
			onchange={(value) => updateItem(index, value)}
			onnext={() => goTo(nextStep(draft, { kind: 'exercise', index }))}
			onfinish={() => goTo({ kind: 'end' })}
			onprevious={index > 0 ? () => goTo({ kind: 'exercise', index: index - 1 }) : undefined}
		/>
	{/key}
	<button class="btn btn-secondary btn-small quit" type="button" onclick={quit}>
		Reprendre plus tard
	</button>
{:else}
	<section class="stack">
		<p class="counter">Fin de séance</p>
		<h1>Bravo, c’est presque fini !</h1>
		<p>Exercices faits : <strong>{doneCount}</strong> sur {items.length}.</p>
		<SafetyNote note={program.safety_note ?? ''} />

		<PainScale bind:value={draft.painAfter} legend="Ta douleur maintenant" />
		{#if painAfterHigh}
			<p class="notice notice-warn" role="status">
				<strong>Ta douleur est élevée : contacte ton kiné.</strong> Il sera prévenu à l’envoi de ta séance.
			</p>
		{/if}

		<EffortScale bind:value={draft.effort} legend="L’effort de ta séance, dans l’ensemble" />

		<DurationPicker bind:value={draft.durationMinutes} measured={measuredDurationShown} />

		{#if program.ask_heart_rate}
			<HeartRateField
				bind:value={draft.heartRate}
				targetMin={program.hr_target_min ?? 0}
				targetMax={program.hr_target_max ?? 0}
			/>
		{/if}

		{#if program.ask_dyspnea}
			<EffortScale
				bind:value={draft.dyspnea}
				levels={DYSPNEA_LEVELS}
				legend="Ton essoufflement à la fin de la séance (facultatif)"
				hint="0 : pas essoufflé du tout. 10 : le plus essoufflé que tu puisses imaginer."
			/>
		{/if}

		{#if program.ask_spo2}
			<Spo2Field bind:value={draft.spo2} />
		{/if}

		<fieldset class="feelings">
			<legend>Comment c’était ?</legend>
			<div role="radiogroup" use:radioGroup aria-label="Comment c’était ?" class="feeling-grid">
				{#each FEELINGS as f (f)}
					<button
						type="button"
						role="radio"
						aria-checked={draft.feeling === f}
						class:selected={draft.feeling === f}
						onclick={() => (draft.feeling = f)}
					>
						<span class="icon" aria-hidden="true">{FEELING_ICONS[f]}</span>
						{FEELING_LABELS[f]}
						{#if draft.feeling === f}<span aria-hidden="true">✓</span>{/if}
					</button>
				{/each}
			</div>
		</fieldset>

		<label class="stack">
			<span>Un mot pour ton kiné ? <span class="muted">(facultatif)</span></span>
			<textarea rows="3" maxlength="1000" bind:value={draft.comment}></textarea>
		</label>

		<button
			class="btn btn-big"
			type="button"
			disabled={!canSubmit(draft) || sending}
			onclick={submit}
		>
			{sending ? 'Envoi…' : 'Envoyer ma séance'}
		</button>
		{#if !canSubmit(draft)}
			<p class="muted small">
				Pour envoyer, choisis ta douleur, ton effort, la durée et ton ressenti{program.ask_heart_rate ||
				program.ask_spo2
					? ' (et corrige ton pouls ou ta saturation, ou laisse-les vides)'
					: ''}.
			</p>
		{/if}
		{#if items.length > 0}
			<button
				class="btn btn-secondary btn-small"
				type="button"
				onclick={() => goTo({ kind: 'exercise', index: items.length - 1 })}
			>
				← Revenir aux exercices
			</button>
		{/if}
	</section>
{/if}

<style>
	h1 {
		font-size: 1.5rem;
		margin: 0;
	}

	.counter {
		margin: 0;
		font-weight: 700;
		color: var(--color-text-muted);
	}

	.big {
		font-size: 1.2rem;
	}

	.btn-big {
		width: 100%;
		min-height: 64px;
		font-size: 1.25rem;
	}

	.voice {
		margin-bottom: 0.75rem;
	}

	.quit {
		margin-top: 1.5rem;
	}

	.result {
		text-align: center;
		padding-top: 1rem;
	}

	.emoji {
		font-size: 3.5rem;
		margin: 0;
	}

	.feelings {
		border: 0;
		margin-inline: 0;
		margin-bottom: 0;
		padding: 0;
	}

	.feelings legend {
		font-weight: 700;
		font-size: 1.1rem;
		margin-bottom: 0.5rem;
	}

	.feeling-grid {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: 0.5rem;
	}

	.feeling-grid button {
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 0.2rem;
		min-height: 88px;
		border: 2px solid var(--color-border);
		border-radius: var(--radius);
		background: var(--color-surface);
		font: inherit;
		font-weight: 700;
		color: var(--color-text);
		cursor: pointer;
	}

	.feeling-grid button.selected {
		border: 3px solid var(--color-primary-dark);
		background: var(--color-primary-soft);
	}

	.icon {
		font-size: 1.8rem;
	}

	textarea {
		width: 100%;
	}

	.new-badges {
		text-align: left;
	}

	.new-badges p {
		margin: 0;
	}

	.new-badges ul {
		list-style: none;
		margin: 0.5rem 0 0;
		padding: 0;
	}

	.new-badges li {
		padding: 0.25rem 0;
		font-size: 1.1rem;
	}
</style>
