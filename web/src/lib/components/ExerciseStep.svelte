<!--
	Un exercice de la séance (un par écran) : animation, dosage, consignes, compteur de séries,
	minuteurs, « Fait » / « Pas fait » et « J'ai mal ».

	Ce composant ne décide rien : il affiche ce que le kiné a prescrit et remonte ce que le
	patient fait (via `onchange`). Au seuil de douleur du kiné, il affiche le message d'arrêt.
-->
<script lang="ts">
	import { startView } from '#lib/viewer/views.ts';
	import { onDestroy, untrack } from 'svelte';
	import Viewer3D from '#lib/components/Viewer3D.svelte';
	import PainScale from '#lib/components/PainScale.svelte';
	import EasyInstructions from '#lib/components/EasyInstructions.svelte';
	import { easyRead, voiceGuide } from '#lib/display-prefs.svelte.ts';
	import {
		HOLD_END,
		PAIN_STOP,
		announceExercise,
		announceHoldStart,
		announceRestEnd,
		announceSetDone
	} from '#lib/voice-guide.ts';
	import { Countdown } from '#lib/countdown.svelte.ts';
	import { IntervalTimer } from '#lib/interval-timer.svelte.ts';
	import {
		PHASE_LABELS,
		announcePhase,
		announceSoon,
		formatClock,
		intervalPlan,
		isIntervalItem,
		shortDuration
	} from '#lib/intervals.ts';
	import { SIDE_LABELS } from '#lib/labels.ts';
	import { platform } from '#lib/platform.ts';
	import { pb } from '#lib/pocketbase.ts';
	import { formatDosage, formatRest } from '#lib/program-items.ts';
	import { describeMovement } from '#lib/movement-description.ts';
	import { htmlToParagraphs } from '#lib/rich-text.ts';
	import {
		countSet,
		markDone,
		markNotDone,
		mirrorForSide,
		reportPain,
		type DraftItem
	} from '#lib/session-flow.ts';
	import type { ProgramItem } from '#lib/types.ts';

	interface Props {
		item: ProgramItem;
		progress: DraftItem;
		index: number;
		count: number;
		painThreshold: number;
		/** Le kiné a activé la pause automatique en cas de douleur sur ce programme. */
		autoPause: boolean;
		onchange: (state: DraftItem) => void;
		/** Passer à l'exercice suivant (ou à la fin s'il n'y en a plus). */
		onnext: () => void;
		/** Aller directement à la fin de la séance (après une douleur au seuil). */
		onfinish: () => void;
		onprevious?: () => void;
	}

	let {
		item,
		progress,
		index,
		count,
		painThreshold,
		autoPause,
		onchange,
		onnext,
		onfinish,
		onprevious
	}: Props = $props();

	const exercise = $derived(item.expand?.exercise);
	const clipUrl = $derived(
		exercise?.animation ? pb.files.getURL(exercise, exercise.animation) : null
	);
	const oneSide = $derived(item.side === 'gauche' || item.side === 'droite');
	const allSetsDone = $derived(progress.setsDone >= item.sets);

	// Guide vocal (B3) : rien n'est dit si le patient ne l'a pas activé.
	function say(text: string) {
		if (voiceGuide.on) platform.speak(text);
	}

	const rest = new Countdown(() => {
		platform.vibrate([200, 100, 200]);
		say(announceRestEnd(progress.setsDone + 1, item.sets));
	});
	const hold = new Countdown(() => {
		platform.vibrate(400);
		say(HOLD_END);
	});
	// Fractionné (idée 8) : minuteur des étapes, annonces (guide vocal) et vibration à chaque
	// changement ; les intervalles actifs finis comptent comme « séries faites ».
	const interval = untrack(() => isIntervalItem(item));
	const intervals = untrack(
		() =>
			new IntervalTimer(intervalPlan(item), {
				onPhase: (i) => {
					platform.vibrate([200, 100, 200]);
					say(announcePhase(intervals.plan, i));
				},
				onSoon: (i) => {
					const text = announceSoon(intervals.plan, i);
					if (text) say(text);
				}
			})
	);
	$effect(() => {
		const done = intervals.state.activeDone;
		untrack(() => {
			if (interval && done > progress.setsDone) onchange({ ...progress, setsDone: done });
		});
	});
	onDestroy(() => {
		rest.stop();
		hold.stop();
		intervals.stop();
	});

	// À l'arrivée sur l'exercice (ou quand le patient active le guide) : annonce de l'exercice.
	$effect(() => {
		if (!voiceGuide.on) return;
		untrack(() => {
			if (progress.stoppedForPain) return;
			say(
				announceExercise({
					index,
					count,
					title: exercise?.title ?? 'Exercice',
					side: item.side,
					sets: item.sets,
					reps: item.reps,
					hold_seconds: item.hold_seconds,
					rest_seconds: item.rest_seconds,
					work_seconds: item.work_seconds,
					warmup_minutes: item.warmup_minutes,
					cooldown_minutes: item.cooldown_minutes
				})
			);
		});
		// Guide coupé, ou exercice quitté : la voix s'arrête tout de suite.
		return () => platform.stopSpeaking();
	});

	function startHold() {
		hold.start(item.hold_seconds);
		say(announceHoldStart(item.hold_seconds));
	}

	let painOpen = $state(false);
	let painValue = $state<number | null>(null);
	let painNoted = $state<number | null>(null);

	function setDone() {
		hold.stop();
		const next = countSet(progress, item.sets);
		onchange(next);
		// Repos automatique entre deux séries (pas après la dernière).
		const resting = next.setsDone < item.sets && item.rest_seconds > 0;
		if (resting) rest.start(item.rest_seconds);
		say(announceSetDone(next.setsDone, item.sets, resting ? item.rest_seconds : 0));
	}

	function finish(done: boolean) {
		rest.stop();
		hold.stop();
		intervals.stop();
		onchange(done ? markDone(progress, item.sets) : markNotDone(progress));
		onnext();
	}

	function painChosen(level: number) {
		const next = reportPain(progress, level, painThreshold);
		onchange(next);
		painOpen = false;
		painValue = null;
		painNoted = level;
		if (next.stoppedForPain) {
			rest.stop();
			hold.stop();
			intervals.stop();
			say(PAIN_STOP);
		}
	}

	const paragraphs = (html: string) => htmlToParagraphs(html);
</script>

<article class="stack exercise" aria-labelledby="exercise-title">
	<!-- Téléphone couché (idée 1, 21/12/2026) : animation à gauche, consignes et boutons à droite,
	     pour que « Série faite » et « Fait » restent visibles téléphone posé au sol. Même ordre
	     de lecture dans les deux sens (titre, animation, consignes, boutons). -->
	<div class="head">
		<p class="counter">Exercice {index + 1} sur {count}</p>
		<h1 id="exercise-title">{exercise?.title ?? 'Exercice'}</h1>
	</div>

	<div class="media">
		<Viewer3D
			{clipUrl}
			label={exercise?.title ?? 'Exercice'}
			initialMirrored={mirrorForSide(item.side)}
			initialView={startView(exercise?.default_view)}
			showMirror={false}
			showAvatarNote={false}
			description={exercise
				? describeMovement({ exercise, side: item.side, animated: clipUrl !== null })
				: []}
		/>
	</div>

	<div class="panel stack">
		{#if easyRead.on && exercise}
			<!-- Lecture facile (B8) : mêmes informations, en étapes courtes avec pictogrammes. -->
			<EasyInstructions {item} {exercise} />
			{#if item.load || item.custom_instructions}
				<section class="card" aria-label="Précisions de ton kiné">
					{#if item.load}<p class="big">Charge : <strong>{item.load}</strong></p>{/if}
					{#if item.custom_instructions}
						<div class="kine-note">
							<p class="small"><strong>Consigne de ton kiné :</strong></p>
							<p>{item.custom_instructions}</p>
						</div>
					{/if}
				</section>
			{/if}
			{#if exercise.muscles || exercise.common_errors}
				<details class="card how">
					<summary>Plus d’infos</summary>
					<div class="stack">
						{#if exercise.muscles}
							<div>
								<h2>Muscles travaillés</h2>
								<p>{exercise.muscles}</p>
							</div>
						{/if}
						{#if exercise.common_errors}
							<div>
								<h2>Erreurs fréquentes</h2>
								<p>{exercise.common_errors}</p>
							</div>
						{/if}
					</div>
				</details>
			{/if}
		{:else}
			<section class="card dosage" aria-label="Ce que tu dois faire">
				<p class="big">{formatDosage(item)}</p>
				<ul class="facts">
					{#if oneSide}<li><strong>{SIDE_LABELS[item.side]}</strong></li>{/if}
					{#if item.side === 'les_deux'}<li><strong>Des deux côtés</strong></li>{/if}
					{#if item.load}<li>Charge : <strong>{item.load}</strong></li>{/if}
					{#if !interval}<li>{formatRest(item.rest_seconds)} entre les séries</li>{/if}
				</ul>
				{#if item.custom_instructions}
					<div class="kine-note">
						<p class="small"><strong>Consigne de ton kiné :</strong></p>
						<p>{item.custom_instructions}</p>
					</div>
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
						{#if exercise.muscles}
							<div>
								<h2>Muscles travaillés</h2>
								<p>{exercise.muscles}</p>
							</div>
						{/if}
						{#if exercise.breathing}
							<div>
								<h2>Respiration</h2>
								<p>{exercise.breathing}</p>
							</div>
						{/if}
						{#if exercise.common_errors}
							<div>
								<h2>Erreurs fréquentes</h2>
								<p>{exercise.common_errors}</p>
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
		{/if}

		{#if progress.stoppedForPain}
			<div class="notice notice-error stop" role="alert">
				<p>
					<strong>
						<span aria-hidden="true">✋</span> Arrête cet exercice et contacte ton kiné.
					</strong>
				</p>
				<p>Douleur notée : {progress.pain}/10. Ton kiné sera prévenu à l’envoi de ta séance.</p>
				{#if autoPause}
					<p>Cet exercice sera mis en pause : c’est ton kiné qui décidera quand le reprendre.</p>
				{/if}
			</div>
			<div class="actions">
				{#if index + 1 < count}
					<button class="btn btn-big" type="button" onclick={onnext}>Exercice suivant</button>
				{/if}
				<button
					class="btn btn-big"
					class:btn-secondary={index + 1 < count}
					type="button"
					onclick={onfinish}
				>
					Terminer la séance
				</button>
			</div>
		{:else}
			{#if interval}
				{@const st = intervals.state}
				{@const phase = intervals.plan[st.index]}
				<section class="card stack intervals" aria-label="Fractionné">
					<p class="big" aria-live="polite">
						Intervalles faits : <strong>{st.activeDone}</strong> sur {item.sets}
						{#if st.done}<span aria-hidden="true"> ✓</span>{/if}
					</p>
					{#if !intervals.started}
						<button class="btn btn-big" type="button" onclick={() => intervals.start()}>
							<span aria-hidden="true">▶</span>&nbsp;Démarrer ({shortDuration(intervals.total)})
						</button>
						<p class="muted small">
							L’app chronomètre et te prévient à chaque changement
							{voiceGuide.on
								? '(voix et vibration)'
								: '(vibration ; active le guide vocal pour entendre)'}.
						</p>
					{:else if st.done}
						<p class="phase-done"><strong>Fractionné terminé.</strong> Touche « Fait ».</p>
					{:else if phase}
						<div class="phase phase-{phase.kind}" role="timer" aria-live="off">
							<p class="phase-name">
								{PHASE_LABELS[phase.kind]}{#if phase.interval && phase.kind === 'actif'}
									<span class="phase-rank">
										{` — intervalle ${phase.interval} sur ${item.sets}`}
									</span>{/if}
							</p>
							<p class="clock">{formatClock(st.remaining)}</p>
							{#if !intervals.running}<p class="small"><strong>En pause</strong></p>{/if}
						</div>
						<div class="phase-actions">
							{#if intervals.running}
								<button class="btn btn-secondary" type="button" onclick={() => intervals.pause()}>
									<span aria-hidden="true">❚❚</span>&nbsp;Pause
								</button>
							{:else}
								<button class="btn" type="button" onclick={() => intervals.start()}>
									<span aria-hidden="true">▶</span>&nbsp;Reprendre
								</button>
							{/if}
							<button class="btn btn-secondary" type="button" onclick={() => intervals.skip()}>
								Étape suivante
							</button>
						</div>
					{/if}
				</section>
			{:else}
				<section class="card stack sets" aria-label="Séries">
					<p class="big" aria-live="polite">
						Séries faites : <strong>{progress.setsDone}</strong> sur {item.sets}
						{#if allSetsDone}<span aria-hidden="true"> ✓</span>{/if}
					</p>

					{#if rest.running}
						<div class="timer" role="timer" aria-live="off">
							<p>Repos : <strong class="seconds">{rest.remaining} s</strong></p>
							<button class="btn btn-secondary" type="button" onclick={() => rest.stop()}>
								Passer le repos
							</button>
						</div>
					{:else if hold.running}
						<div class="timer" role="timer" aria-live="off">
							<p>Maintiens la position : <strong class="seconds">{hold.remaining} s</strong></p>
							<button class="btn btn-secondary" type="button" onclick={() => hold.stop()}>
								Arrêter le chrono
							</button>
						</div>
					{:else if !allSetsDone}
						{#if item.hold_seconds > 0}
							<button class="btn btn-secondary" type="button" onclick={startHold}>
								<span aria-hidden="true">⏱</span>&nbsp;Chrono de maintien ({item.hold_seconds} s)
							</button>
						{/if}
						<button class="btn btn-big" type="button" onclick={setDone}>
							<span aria-hidden="true">✓</span>&nbsp;Série faite
						</button>
					{/if}
				</section>
			{/if}

			{#if painNoted !== null}
				<p class="notice notice-info" role="status">Douleur notée : {painNoted}/10.</p>
			{/if}

			{#if painOpen}
				<section class="card stack" aria-label="Signaler une douleur">
					<PainScale
						bind:value={painValue}
						legend="Quelle douleur ressens-tu maintenant ?"
						onchange={painChosen}
					/>
					<button class="btn btn-secondary" type="button" onclick={() => (painOpen = false)}>
						Annuler
					</button>
				</section>
			{:else}
				<button class="btn btn-danger pain-btn" type="button" onclick={() => (painOpen = true)}>
					<span aria-hidden="true">⚠️</span>&nbsp;J’ai mal
				</button>
			{/if}

			<div class="actions">
				<button class="btn btn-big" type="button" onclick={() => finish(true)}>
					<span aria-hidden="true">✓</span>&nbsp;Fait
				</button>
				<button class="btn btn-big btn-secondary" type="button" onclick={() => finish(false)}>
					<span aria-hidden="true">✗</span>&nbsp;Pas fait
				</button>
			</div>
		{/if}

		{#if onprevious}
			<button class="btn btn-secondary btn-small back" type="button" onclick={onprevious}>
				← Exercice précédent
			</button>
		{/if}
	</div>
</article>

<style>
	.phase {
		padding: 0.75rem 1rem;
		border-radius: var(--radius);
		border: 3px solid var(--color-border);
		text-align: center;
	}

	/* L'étape est écrite en toutes lettres : la couleur de bordure ne fait que la doubler. */
	.phase-actif {
		border-color: var(--color-primary);
	}

	.phase p {
		margin: 0;
	}

	.phase-name {
		font-size: 1.35rem;
		font-weight: 700;
	}

	.phase-rank {
		font-size: 1rem;
		font-weight: 600;
	}

	.clock {
		font-size: 3rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		line-height: 1.1;
	}

	.phase-actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.phase-actions .btn {
		flex: 1 1 8rem;
		min-height: 56px;
	}

	.phase-done {
		margin: 0;
		font-size: 1.15rem;
	}

	.counter {
		margin: 0;
		font-weight: 700;
		color: var(--color-text-muted);
	}

	h1 {
		font-size: 1.5rem;
		margin: 0;
	}

	.big {
		font-size: 1.25rem;
		margin: 0;
	}

	.facts {
		margin: 0.5rem 0 0;
		padding-left: 1.2rem;
	}

	.kine-note {
		margin-top: 0.75rem;
		padding: 0.5rem 0.75rem;
		border-left: 4px solid var(--color-primary);
		background: var(--color-primary-soft);
		border-radius: var(--radius);
	}

	.kine-note p {
		margin: 0.2rem 0;
	}

	.how summary {
		min-height: var(--tap-min);
		display: flex;
		align-items: center;
		font-weight: 700;
		cursor: pointer;
	}

	.how h2 {
		font-size: 1.05rem;
		margin: 0 0 0.25rem;
	}

	.how p {
		margin: 0 0 0.5rem;
	}

	.timer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		flex-wrap: wrap;
		padding: 0.75rem;
		border: 2px solid var(--color-primary);
		border-radius: var(--radius);
		background: var(--color-primary-soft);
	}

	.timer p {
		margin: 0;
		font-size: 1.2rem;
	}

	.seconds {
		font-size: 2rem;
		font-variant-numeric: tabular-nums;
	}

	.btn-big {
		width: 100%;
		min-height: 64px;
		font-size: 1.25rem;
	}

	.pain-btn {
		width: 100%;
	}

	.actions {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
	}

	.stop + .actions {
		grid-template-columns: minmax(0, 1fr);
	}

	.stop p {
		margin: 0.25rem 0;
	}

	.stop strong {
		font-size: 1.2rem;
	}

	.back {
		align-self: flex-start;
	}

	.head p,
	.head h1 {
		margin: 0;
	}

	/*
	 * Téléphone couché (largeur ≥ 36rem, hauteur ≤ 32rem, en paysage) : deux colonnes. L'animation
	 * reste à l'écran (collée en haut) pendant que la colonne de droite défile ; la colonne du
	 * contenu de l'espace patient s'élargit pour cette page seulement (:has).
	 */
	@media (orientation: landscape) and (min-width: 36rem) and (max-height: 32rem) {
		:global(main.patient:has(.exercise)) {
			max-width: 64rem;
		}

		.exercise {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			grid-template-areas:
				'media head'
				'media panel';
			grid-template-rows: auto 1fr;
			column-gap: 1rem;
			row-gap: 0.5rem;
			align-items: start;
		}

		.exercise > * {
			margin: 0;
		}

		.head {
			grid-area: head;
		}

		.head h1 {
			font-size: 1.25rem;
		}

		.media {
			grid-area: media;
			position: sticky;
			/* Sous le bandeau « Prototype » (collé en haut, ≈ 2,2 rem). */
			top: calc(2.4rem + var(--safe-top, 0px));
		}

		/* L'animation tient dans la hauteur de l'écran, commandes comprises. */
		.media :global(.stage) {
			aspect-ratio: auto;
			height: calc(100dvh - 12rem);
			min-height: 9rem;
			max-height: none;
		}

		/*
		 * Colonne de droite compacte : tout ce qui sert pendant l'exercice (séries, « J'ai mal »,
		 * « Fait » / « Pas fait ») tient dans un écran de téléphone couché, sans défiler.
		 */
		.panel {
			grid-area: panel;
			display: grid;
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: 0.5rem;
		}

		.panel > :global(*) {
			grid-column: 1 / -1;
			margin: 0;
		}

		.panel :global(.card) {
			padding: 0.5rem 0.8rem;
		}

		.panel .big {
			font-size: 1.05rem;
		}

		.facts {
			display: flex;
			flex-wrap: wrap;
			gap: 0 0.75rem;
			margin-top: 0.15rem;
			padding-left: 0;
			list-style: none;
			font-size: 0.95rem;
		}

		/* Points de séparation dessinés (la liste reste une liste pour les lecteurs d'écran). */
		.facts li + li::before {
			content: '·';
			margin-right: 0.75rem;
			color: var(--color-text-muted);
		}

		.panel > .how {
			padding-block: 0;
		}

		.sets {
			display: flex;
			flex-wrap: wrap;
			align-items: center;
			gap: 0.5rem;
		}

		.sets > :global(*) {
			margin: 0;
		}

		.sets .big {
			flex: 1 1 7rem;
		}

		.sets .btn-big {
			flex: 1 1 9rem;
			width: auto;
		}

		.btn-big {
			min-height: 56px;
			font-size: 1.1rem;
		}

		/* « J'ai mal » sur la même ligne que « Fait » et « Pas fait ». */
		.panel > .pain-btn {
			grid-column: 1;
			min-height: 56px;
		}

		.panel > .pain-btn + .actions {
			grid-column: 2 / -1;
		}

		.actions {
			gap: 0.5rem;
		}
	}
</style>
