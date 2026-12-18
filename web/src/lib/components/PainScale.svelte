<!--
	Échelle de douleur 0 à 10, en gros boutons (patients âgés, téléphone).
	Le chiffre est toujours écrit : la couleur n'est qu'un repère en plus.
-->
<script lang="ts">
	import { radioGroup } from '#lib/radio-group.ts';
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
	<div class="scale" role="radiogroup" use:radioGroup aria-label={legend}>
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

	/* 6 colonnes au plus, jamais sous 48 px : sur un écran de 320 px (ou texte agrandi), la
	   grille passe à 5 colonnes au lieu de déborder (WCAG 1.4.10). */
	.scale {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(max(48px, calc((100% - 2.5rem) / 6)), 1fr));
		gap: 0.5rem;
	}

	/* Teintes du vert au rouge (repère en plus du chiffre, jamais seul) ; luminosités inversées
	   en mode sombre pour garder le contraste du chiffre. */
	.scale {
		--line-l: 38%;
		--soft-s: 60%;
		--soft-l: 94%;
		--full-l: 32%;
		--full-text: #fff;
	}

	@media screen {
		:global(:root[data-theme='dark']) .scale {
			--line-l: 62%;
			--soft-s: 30%;
			--soft-l: 18%;
			--full-l: 74%;
			--full-text: #121518;
		}
	}

	button {
		min-height: 56px;
		min-width: 0;
		padding: 0;
		border-radius: var(--radius);
		border: 2px solid hsl(var(--hue) 45% var(--line-l));
		background: hsl(var(--hue) var(--soft-s) var(--soft-l));
		color: var(--color-text);
		font: inherit;
		font-size: 1.35rem;
		font-weight: 700;
		cursor: pointer;
	}

	/* Choisi : fond plein + contour épais + coche, pas seulement la couleur. */
	button.selected {
		background: hsl(var(--hue) 50% var(--full-l));
		border-color: var(--color-text);
		border-width: 3px;
		color: var(--full-text);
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
