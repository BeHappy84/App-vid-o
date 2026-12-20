<!--
	Réglage « Taille du texte » (menu, 20/12/2026) : s'ajoute à celle du téléphone. Liste
	déroulante native, comme « Couleurs de l'écran » : le système ouvre son grand sélecteur.
-->
<script lang="ts">
	import { setTextScale, textScale } from '#lib/display-prefs.svelte.ts';
	import { TEXT_SCALES, type TextScale } from '#lib/text-scale.ts';

	const uid = $props.id();
	const id = `text-scale-${uid}`;
</script>

<div class="text-scale">
	<label for={id}>
		<span aria-hidden="true">A<span class="big">A</span></span> Taille du texte
	</label>
	<select
		{id}
		value={textScale.value}
		onchange={(e) => setTextScale(e.currentTarget.value as TextScale)}
	>
		{#each TEXT_SCALES as option (option.value)}
			<option value={option.value}>{option.label}</option>
		{/each}
	</select>
</div>

<style>
	.text-scale {
		display: grid;
		gap: 0.3rem;
	}

	.big {
		font-size: 1.3em;
	}
</style>
