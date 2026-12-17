<!--
	Consignes d'un exercice en lecture facile (tâche B8) : dosage en mots simples, puis
	« Mets-toi en place », « Fais le mouvement », « Respire », « Attention », une phrase par
	ligne, chaque rubrique avec son pictogramme. Bouton « Écouter » quand l'appareil sait lire à
	voix haute. Le texte vient de la fiche (rien n'est réécrit, voir easy-read.ts).
-->
<script lang="ts">
	import { onDestroy } from 'svelte';
	import EasyIcon from '#lib/components/EasyIcon.svelte';
	import { easyDosage, easySections, easySpeech } from '#lib/easy-read.ts';
	import { SIDE_LABELS } from '#lib/labels.ts';
	import { platform } from '#lib/platform.ts';
	import type { Exercise, ProgramItem } from '#lib/types.ts';

	let { item, exercise }: { item: ProgramItem; exercise: Exercise } = $props();

	const dosage = $derived(easyDosage(item));
	const sections = $derived(easySections(exercise));
	const sideLine = $derived(
		item.side === 'gauche' || item.side === 'droite'
			? `${SIDE_LABELS[item.side]}.`
			: item.side === 'les_deux'
				? 'Fais les deux côtés.'
				: ''
	);

	let speaking = $state(false);
	function toggleSpeech() {
		if (speaking) {
			platform.stopSpeaking();
			speaking = false;
			return;
		}
		const lines = sideLine ? [...dosage, sideLine] : dosage;
		speaking = true; // avant : `onend` peut être appelé tout de suite si la voix manque
		platform.speak(easySpeech(exercise.title, lines, sections), () => (speaking = false));
	}
	// On ne laisse pas la voix continuer sur l'exercice suivant.
	onDestroy(() => {
		if (speaking) platform.stopSpeaking();
	});
</script>

<section class="card easy stack" aria-labelledby="easy-dosage-title">
	<h2 id="easy-dosage-title" class="sr-only">Ce que tu dois faire</h2>
	<ul class="dosage">
		{#each dosage as line (line)}<li>{line}</li>{/each}
		{#if sideLine}<li><strong>{sideLine}</strong></li>{/if}
	</ul>
	{#if platform.canSpeak}
		<button class="btn btn-secondary" type="button" onclick={toggleSpeech}>
			<span aria-hidden="true">{speaking ? '■' : '🔊'}</span>&nbsp;{speaking
				? 'Arrêter la lecture'
				: 'Écouter les consignes'}
		</button>
	{/if}
</section>

{#each sections as section (section.kind)}
	<section
		class="card easy-section"
		class:careful={section.kind === 'careful'}
		aria-labelledby="easy-{section.kind}"
	>
		<h2 id="easy-{section.kind}">
			<EasyIcon kind={section.kind} />
			<span>{section.title}</span>
		</h2>
		{#if section.kind === 'move' && section.lines.length > 1}
			<ol>
				{#each section.lines as line, i (i)}<li>{line}</li>{/each}
			</ol>
		{:else}
			<ul>
				{#each section.lines as line, i (i)}<li>{line}</li>{/each}
			</ul>
		{/if}
	</section>
{/each}

<style>
	.dosage {
		list-style: none;
		margin: 0;
		padding: 0;
		font-size: 1.3rem;
		font-weight: 700;
	}

	.dosage li + li {
		margin-top: 0.35rem;
	}

	.easy-section h2 {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		margin: 0 0 0.5rem;
		font-size: 1.3rem;
		color: var(--color-primary-dark);
	}

	.easy-section.careful {
		border-left: 6px solid var(--color-warn);
	}

	.easy-section.careful h2 {
		color: var(--color-warn);
	}

	ol,
	ul {
		margin: 0;
		padding-left: 1.6rem;
		font-size: 1.2rem;
		line-height: 1.55;
	}

	ul {
		list-style: disc;
	}

	li + li {
		margin-top: 0.5rem;
	}

	ol li::marker {
		font-weight: 800;
	}
</style>
