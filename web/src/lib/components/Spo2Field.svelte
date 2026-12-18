<!--
	Saturation de fin de séance (B12), seulement si le kiné l'a demandée. Facultative ; la valeur
	n'est jamais jugée (pas de couleur, pas de « trop bas ») : le kiné reçoit une alerte selon
	SON seuil, et les consignes de sécurité sont les siennes.
-->
<script lang="ts">
	import FieldError from './FieldError.svelte';
	import { SPO2_MAX, SPO2_MIN, parseSpo2 } from '#lib/breathing.ts';

	interface Props {
		value: number | null;
	}

	let { value = $bindable() }: Props = $props();

	// Texte tapé, gardé tel quel (une faute de frappe n'est pas effacée sous les doigts).
	let text = $state(value !== null && Number.isFinite(value) ? String(value) : '');
	const invalid = $derived(value !== null && Number.isNaN(value));
</script>

<div class="stack spo2">
	<label for="spo2">
		<span aria-hidden="true">🫁</span> Ta saturation à la fin de la séance
		<span class="muted">(facultatif)</span>
	</label>
	<p id="spo2-hint" class="muted small">
		Le chiffre en % lu sur ton oxymètre (la pince au bout du doigt), comme ton kiné te l’a montré.
	</p>
	<div class="row">
		<input
			id="spo2"
			inputmode="numeric"
			autocomplete="off"
			maxlength="3"
			bind:value={text}
			oninput={() => (value = parseSpo2(text))}
			aria-invalid={invalid}
			aria-describedby="spo2-hint spo2-error"
		/>
		<span aria-hidden="true">%</span>
	</div>
	<FieldError
		id="spo2-error"
		message={invalid
			? `Écris un nombre entre ${SPO2_MIN} et ${SPO2_MAX}, ou laisse vide.`
			: undefined}
	/>
</div>

<style>
	.spo2 label {
		font-size: 1.1rem;
	}

	.spo2 p {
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
