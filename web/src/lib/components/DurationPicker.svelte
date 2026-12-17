<!--
	Durée de la séance en minutes : proposée d'après la mesure (début → fin), le patient la
	corrige d'un geste avec − / + (pas de 5 min) ou en tapant le nombre.
-->
<script lang="ts">
	import { DURATION_MAX, DURATION_MIN, stepDuration } from '#lib/effort.ts';

	interface Props {
		value: number | null;
		/** La valeur affichée vient de la mesure automatique (texte d'aide adapté). */
		measured: boolean;
	}

	let { value = $bindable(), measured }: Props = $props();

	function onInput(event: Event) {
		const n = (event.currentTarget as HTMLInputElement).valueAsNumber;
		value = Number.isInteger(n) && n >= DURATION_MIN && n <= DURATION_MAX ? n : null;
	}
</script>

<fieldset class="duration">
	<legend>Durée de ta séance</legend>
	<p class="hint" id="duration-hint">
		{measured
			? 'Calculée depuis le début de ta séance. Corrige-la si besoin.'
			: 'Indique à peu près combien de minutes a duré ta séance.'}
	</p>
	<div class="row">
		<button
			type="button"
			class="step"
			aria-label="5 minutes de moins"
			onclick={() => (value = stepDuration(value, -5))}
		>
			−
		</button>
		<label class="field">
			<input
				type="number"
				inputmode="numeric"
				min={DURATION_MIN}
				max={DURATION_MAX}
				value={value ?? ''}
				oninput={onInput}
				aria-describedby="duration-hint"
				aria-label="Durée en minutes"
			/>
			<span aria-hidden="true">min</span>
		</label>
		<button
			type="button"
			class="step"
			aria-label="5 minutes de plus"
			onclick={() => (value = stepDuration(value, 5))}
		>
			+
		</button>
	</div>
</fieldset>

<style>
	.duration {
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

	.row {
		display: grid;
		grid-template-columns: 64px 1fr 64px;
		gap: 0.5rem;
		align-items: center;
	}

	.step {
		min-height: 56px;
		border: 2px solid var(--color-primary-dark);
		border-radius: 12px;
		background: var(--color-surface);
		color: var(--color-primary-dark);
		font: inherit;
		font-size: 1.8rem;
		font-weight: 700;
		cursor: pointer;
	}

	.step:focus-visible,
	input:focus-visible {
		outline: 3px solid var(--color-primary-dark);
		outline-offset: 2px;
	}

	.field {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.5rem;
		font-size: 1.25rem;
		font-weight: 700;
	}

	input {
		width: 5.5rem;
		min-height: 56px;
		font-size: 1.5rem;
		font-weight: 700;
		text-align: center;
	}
</style>
