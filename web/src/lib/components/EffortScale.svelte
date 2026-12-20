<!--
	Effort ressenti sur la séance : échelle CR10 de Borg (libellés de Foster 2001), en gros
	boutons. Chaque bouton porte le chiffre, le libellé de l'échelle quand il y en a un, et une
	barre dont la HAUTEUR grandit avec l'effort : le repère visuel ne dépend pas de la couleur.
	Lecteur d'écran : « 6 sur 10, entre difficile et très difficile ».
-->
<script lang="ts">
	import { radioGroup } from '#lib/radio-group.ts';
	import { EFFORT_LEVELS, levelLabel, type EffortLevel } from '#lib/effort.ts';

	interface Props {
		value: number | null;
		legend: string;
		/** Échelle sur 10 (effort par défaut ; essoufflement pour B12). */
		levels?: readonly EffortLevel[];
		hint?: string;
	}

	let {
		value = $bindable(),
		legend,
		levels = EFFORT_LEVELS,
		hint = 'Pense à l’ensemble de la séance, pas seulement au dernier exercice.'
	}: Props = $props();
	const uid = $props.id();
</script>

<fieldset class="effort">
	<legend>{legend}</legend>
	<p class="hint" id={`${uid}-hint`}>{hint}</p>
	<div
		class="scale"
		role="radiogroup"
		use:radioGroup
		aria-label={legend}
		aria-describedby={`${uid}-hint`}
	>
		{#each levels as level (level.value)}
			<button
				type="button"
				role="radio"
				aria-checked={value === level.value}
				aria-label={level.spoken}
				class:selected={value === level.value}
				onclick={() => (value = level.value)}
			>
				<span class="bar" aria-hidden="true" style:--h={`${8 + level.value * 3.2}px`}></span>
				<span class="num">{level.value}</span>
				{#if level.label}<span class="label">{level.label}</span>{/if}
			</button>
		{/each}
	</div>
	{#if value !== null}
		<p class="chosen" aria-live="polite">
			Tu as choisi : <strong>{value}/10</strong> — {levelLabel(levels, value)}
		</p>
	{/if}
</fieldset>

<style>
	.effort {
		border: 0;
		margin: 1rem 0 0;
		padding: 0;
	}

	legend {
		font-size: 1.25rem;
		font-weight: 700;
		margin-bottom: 0.25rem;
		padding: 0;
	}

	.hint {
		margin: 0 0 0.75rem;
		color: var(--color-text-muted);
	}

	/* Une ligne par niveau sur téléphone : libellés lisibles en grand, sans abréviation. */
	.scale {
		display: grid;
		gap: 0.4rem;
	}

	button {
		display: grid;
		grid-template-columns: 2.5rem 2.5rem 1fr;
		align-items: center;
		gap: 0.5rem;
		min-height: 52px;
		padding: 0.35rem 0.75rem;
		border: 2px solid var(--color-border);
		border-radius: 12px;
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.bar {
		align-self: end;
		justify-self: center;
		width: 1.25rem;
		height: var(--h);
		max-height: 42px;
		border: 2px solid currentColor;
		border-radius: 3px;
		background: transparent;
	}

	.num {
		font-size: 1.35rem;
		font-weight: 700;
		text-align: center;
	}

	.label {
		font-weight: 700;
	}

	/* Choisi : fond plein + contour épais + coche, pas seulement la couleur. */
	button.selected {
		border: 3px solid var(--color-primary-dark);
		background: var(--color-primary-dark);
		color: var(--color-on-primary);
	}

	button.selected .bar {
		background: currentColor;
	}

	button.selected .label::after,
	button.selected:not(:has(.label)) .num::after {
		content: ' ✓';
	}

	button:focus-visible {
		outline: 3px solid var(--color-primary-dark);
		outline-offset: 2px;
	}

	.chosen {
		margin: 0.75rem 0 0;
		font-size: 1.1rem;
	}

	@media (min-width: 640px) {
		.scale {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
</style>
