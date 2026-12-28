<!--
	Routine d'étirement côté patient (D17) : un étirement par écran, côté gauche puis côté droit,
	animation, consignes, minuteur de maintien. Ce que le kiné a choisi, rien de plus : l'app ne
	modifie rien et n'enregistre rien (pas de séance, pas d'alerte).
-->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import Viewer3D from '#lib/components/Viewer3D.svelte';
	import { Countdown } from '#lib/countdown.svelte.ts';
	import { voiceGuide } from '#lib/display-prefs.svelte.ts';
	import { describeMovement } from '#lib/movement-description.ts';
	import { platform } from '#lib/platform.ts';
	import { pb } from '#lib/pocketbase.ts';
	import { htmlToParagraphs } from '#lib/rich-text.ts';
	import {
		routineDosageText,
		routineMinutes,
		routineShortTitle,
		routineSteps,
		stepSideLabel,
		stepTarget,
		stepTimerSeconds
	} from '#lib/stretch-routines.ts';
	import { startView } from '#lib/viewer/views.ts';
	import type { Exercise } from '#lib/types.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const routine = $derived(data.routine);
	const byId = $derived(new Map((routine.expand?.exercises ?? []).map((e: Exercise) => [e.id, e])));
	const steps = $derived(routineSteps(routine.items));
	const title = $derived(routineShortTitle(routine.title));

	/** -1 = présentation, steps.length = fin. */
	let index = $state(-1);
	let done = $state(0);

	const step = $derived(index >= 0 && index < steps.length ? steps[index] : null);
	const exercise = $derived(step ? (byId.get(step.exercise) ?? null) : null);
	const clipUrl = $derived(
		exercise?.animation ? pb.files.getURL(exercise, exercise.animation) : null
	);
	const target = $derived(step ? stepTarget(step) : 0);
	const holdSeconds = $derived(step ? stepTimerSeconds(step) : 0);

	function say(text: string) {
		if (voiceGuide.on) platform.speak(text);
	}

	const hold = new Countdown(() => {
		platform.vibrate(400);
		done = Math.min(target, done + 1);
		say(done >= target ? 'Relâche. C’est fait pour cet étirement.' : 'Relâche doucement.');
	});
	onDestroy(() => hold.stop());

	function go(to: number) {
		hold.stop();
		done = 0;
		index = to;
		window.scrollTo({ top: 0 });
	}

	function startHold() {
		say(`Tiens ${holdSeconds} secondes.`);
		hold.start(holdSeconds);
	}

	const paragraphs = (html: string) => htmlToParagraphs(html);
</script>

<svelte:head><title>{title} — mes étirements — KinéSuivi</title></svelte:head>

<div class="routine stack">
	{#if index === -1}
		<p class="small"><a href="/patient">← Accueil</a></p>
		<h1>{title}</h1>
		<p class="big">
			{steps.length} étape{steps.length > 1 ? 's' : ''} · environ {routineMinutes(routine.items)} min
		</p>
		{#if routine.note}
			<div class="card kine-note">
				<p class="small"><strong>Le mot de ton kiné :</strong></p>
				<p>{routine.note}</p>
			</div>
		{/if}
		<div class="card safety">
			<p>
				<strong><span aria-hidden="true">✋</span> Un étirement tire, il ne fait pas mal.</strong>
				Va doucement, sans à-coups, et respire. Si ça fait mal, si tu as des fourmillements ou la tête
				qui tourne : arrête et parles-en à ton kiné.
			</p>
		</div>
		<ol class="plan">
			{#each routine.items as it, i (i)}
				{@const ex = byId.get(it.exercise)}
				<li>
					<strong>{ex?.title ?? 'Étirement'}</strong>
					<span class="muted d-block">
						{routineDosageText(it)}{it.side === 'les_deux' ? ', de chaque côté' : ''}
					</span>
				</li>
			{/each}
		</ol>
		<button class="btn btn-big" type="button" onclick={() => go(0)}>Commencer</button>
	{:else if step}
		<p class="counter">Étape {index + 1} sur {steps.length}</p>
		<h1>{exercise?.title ?? 'Étirement'}</h1>
		{#if step.side}
			<p class="side">
				<span aria-hidden="true">{step.side === 'gauche' ? '◀' : '▶'}</span>
				{stepSideLabel(step.side)}
			</p>
		{/if}

		{#key `${index}`}
			<Viewer3D
				{clipUrl}
				label={exercise?.title ?? 'Étirement'}
				initialMirrored={step.side === 'droite'}
				initialView={startView(exercise?.default_view)}
				showMirror={false}
				showAvatarNote={false}
				description={exercise
					? describeMovement({
							exercise,
							side: step.side ?? 'sans_objet',
							animated: clipUrl !== null
						})
					: []}
			/>
		{/key}

		<section class="card dosage stack" aria-label="Ce que tu dois faire">
			<p class="big">{routineDosageText(step)}</p>
			{#if step.note}
				<div class="kine-note">
					<p class="small"><strong>Consigne de ton kiné :</strong></p>
					<p>{step.note}</p>
				</div>
			{/if}
			{#if holdSeconds > 0}
				<p class="count" aria-live="polite">
					{step.reps > 0 ? 'Répétitions' : 'Maintiens'} faits : <strong>{done} sur {target}</strong>
				</p>
				{#if hold.running}
					<p class="timer" role="timer" aria-live="off">
						<span class="timer-value">{hold.remaining}</span> s
					</p>
					<button class="btn btn-secondary" type="button" onclick={() => hold.stop()}>
						Arrêter le minuteur
					</button>
				{:else}
					<button class="btn" type="button" onclick={startHold} disabled={done >= target}>
						{done >= target ? 'C’est fait' : `Tenir ${holdSeconds} s`}
					</button>
				{/if}
			{:else}
				<p>À ton rythme, lentement.</p>
			{/if}
		</section>

		{#if exercise}
			<details class="card how">
				<summary>Comment faire</summary>
				<div class="stack">
					{#if exercise.start_position}
						<div>
							<h2>Position de départ</h2>
							<p>{exercise.start_position}</p>
						</div>
					{/if}
					{#if exercise.instructions}
						<div>
							<h2>Déroulé</h2>
							{#each paragraphs(exercise.instructions) as p, i (i)}<p>{p}</p>{/each}
						</div>
					{/if}
					{#if exercise.breathing}
						<div>
							<h2>Respiration</h2>
							<p>{exercise.breathing}</p>
						</div>
					{/if}
					{#if exercise.precautions}
						<div>
							<h2>Précautions</h2>
							<p>{exercise.precautions}</p>
						</div>
					{/if}
				</div>
			</details>
		{/if}

		<div class="actions">
			<button class="btn btn-big" type="button" onclick={() => go(index + 1)}>
				{index + 1 < steps.length ? 'Étape suivante' : 'Terminer'}
			</button>
			<button class="btn btn-secondary" type="button" onclick={() => go(index - 1)}>
				{index > 0 ? 'Étape précédente' : 'Retour à la présentation'}
			</button>
		</div>
	{:else}
		<h1>Routine terminée <span aria-hidden="true">🎉</span></h1>
		<p class="big">Bravo, tu as fini « {title} ».</p>
		<p>Si un étirement t’a fait mal, parles-en à ton kiné à ta prochaine séance.</p>
		<a class="btn btn-big" href="/patient">Retour à l’accueil</a>
		<button class="btn btn-secondary" type="button" onclick={() => go(-1)}>Recommencer</button>
	{/if}
</div>

<style>
	.routine h1 {
		font-size: 1.6rem;
		margin: 0;
	}

	.routine p {
		margin: 0;
	}

	.big {
		font-size: 1.3rem;
		font-weight: 700;
	}

	.counter {
		font-weight: 700;
		color: var(--color-text-muted);
	}

	.side {
		font-size: 1.25rem;
		font-weight: 800;
		display: inline-flex;
		gap: 0.5rem;
		align-items: center;
		align-self: flex-start;
		padding: 0.3rem 0.8rem;
		border: 2px solid var(--color-primary);
		border-radius: var(--radius);
	}

	.kine-note {
		border-left: var(--accent-bar) solid var(--color-primary);
		padding-left: 0.75rem;
	}

	.safety {
		border-left: var(--accent-bar) solid var(--color-warn);
	}

	.plan {
		margin: 0;
		padding-left: 1.4rem;
		display: grid;
		gap: 0.5rem;
	}

	.d-block {
		display: block;
	}

	.count {
		font-size: 1.1rem;
	}

	.timer {
		font-size: 1.2rem;
	}

	.timer-value {
		font-family: var(--font-display);
		font-size: 3rem;
		font-weight: 800;
		line-height: 1;
	}

	.dosage .btn {
		min-height: 56px;
		font-size: 1.15rem;
	}

	.how h2 {
		font-size: 1.05rem;
		margin: 0 0 0.25rem;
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
		font-weight: 700;
		cursor: pointer;
	}

	.actions {
		display: grid;
		gap: 0.75rem;
	}

	.btn-big {
		width: 100%;
		min-height: 64px;
		font-size: min(1.3rem, 9vw);
	}
</style>
