<!--
	Échelle de douleur 0 à 10, en gros boutons (patients âgés, téléphone).
	Le chiffre est toujours écrit : la couleur n'est qu'un repère en plus.
-->
<script lang="ts">
	interface Props {
		value: number | null;
		/** Question posée, ex. « Ta douleur avant de commencer ». */
		legend: string;
		onchange?: (value: number) => void;
	}

	let { value = $bindable(), legend, onchange }: Props = $props();

	const LEVELS = Array.from({ length: 11 }, (_, i) => i);

	function choose(level: number) {
		value = level;
		onchange?.(level);
	}

	/** Teinte du vert (0) au rouge (10), seulement en complément du chiffre. */
	const hue = (level: number) => 130 - level * 13;
</script>

<fieldset class="pain">
	<legend>{legend}</legend>
	<div class="scale" role="radiogroup" aria-label={legend}>
		{#each LEVELS as level (level)}
			<button
				type="button"
				role="radio"
				aria-checked={value === level}
				aria-label={`${level} sur 10`}
				class:selected={value === level}
				style:--hue={hue(level)}
				onclick={() => choose(level)}
			>
				{level}
			</button>
		{/each}
	</div>
	<div class="ends" aria-hidden="true">
		<span>0 = aucune douleur</span>
		<span>10 = douleur maximale</span>
	</div>
	{#if value !== null}
		<p class="chosen" aria-live="polite">Tu as choisi : <strong>{value}/10</strong></p>
	{/if}
</fieldset>

<style>
	.pain {
		border: 0;
		margin: 0;
		padding: 0;
	}

	legend {
		font-size: 1.25rem;
		font-weight: 700;
		margin-bottom: 0.75rem;
		padding: 0;
	}

	.scale {
		display: grid;
		grid-template-columns: repeat(6, 1fr);
		gap: 0.5rem;
	}

	button {
		min-height: 56px;
		border-radius: var(--radius);
		border: 2px solid hsl(var(--hue) 60% 55%);
		background: hsl(var(--hue) 30% 18%);
		color: var(--color-text);
		font: inherit;
		font-size: 1.35rem;
		font-weight: 700;
		cursor: pointer;
	}

	/* Choisi : fond plein + contour épais + coche, pas seulement la couleur. */
	button.selected {
		background: hsl(var(--hue) 65% 62%);
		border-color: var(--color-text);
		border-width: 3px;
		color: var(--color-on-primary);
	}

	button.selected::after {
		content: ' ✓';
		font-size: 0.9rem;
	}

	button:focus-visible {
		outline: 3px solid var(--color-focus);
		outline-offset: 2px;
	}

	.ends {
		display: flex;
		justify-content: space-between;
		gap: 1rem;
		margin-top: 0.5rem;
		font-size: 0.9rem;
		color: var(--color-text-muted);
	}

	.chosen {
		margin: 0.75rem 0 0;
		font-size: 1.1rem;
	}
</style>
