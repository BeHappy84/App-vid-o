<!--
	Fréquence cardiaque de fin de séance (B11), seulement si le kiné l'a demandée. Facultative ;
	la fourchette du kiné est rappelée telle quelle, la valeur n'est jamais jugée (pas de couleur,
	pas de « trop haut »).
-->
<script lang="ts">
	import FieldError from './FieldError.svelte';
	import { HR_MAX, HR_MIN, parseHeartRate, targetText } from '#lib/heart-rate.ts';

	interface Props {
		value: number | null;
		targetMin: number;
		targetMax: number;
	}

	let { value = $bindable(), targetMin, targetMax }: Props = $props();

	// Texte tapé, gardé tel quel (une faute de frappe n'est pas effacée sous les doigts).
	let text = $state(value !== null && Number.isFinite(value) ? String(value) : '');
	const invalid = $derived(value !== null && Number.isNaN(value));
	const target = $derived(targetText(targetMin, targetMax));
</script>

<div class="stack hr">
	<label for="heart-rate">
		<span aria-hidden="true">❤️</span> Ton pouls à la fin de la séance
		<span class="muted">(facultatif)</span>
	</label>
	<p id="heart-rate-hint" class="muted small">
		En battements par minute, mesuré comme ton kiné te l’a montré.
		{#if target}<br /><strong>{target}</strong>{/if}
	</p>
	<div class="row">
		<input
			id="heart-rate"
			inputmode="numeric"
			autocomplete="off"
			maxlength="3"
			bind:value={text}
			oninput={() => (value = parseHeartRate(text))}
			aria-invalid={invalid}
			aria-describedby="heart-rate-hint heart-rate-error"
		/>
		<span aria-hidden="true">/ min</span>
	</div>
	<FieldError
		id="heart-rate-error"
		message={invalid ? `Écris un nombre entre ${HR_MIN} et ${HR_MAX}, ou laisse vide.` : undefined}
	/>
</div>

<style>
	.hr label {
		font-size: 1.1rem;
	}

	.hr p {
		margin: 0;
	}

	.row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.row input {
		max-width: 8rem;
		font-size: 1.35rem;
		font-weight: 700;
	}
</style>
