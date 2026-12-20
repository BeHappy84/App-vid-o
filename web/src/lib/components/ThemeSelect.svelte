<!--
	Réglage « Couleurs de l'écran » (B1b) : automatique, clair ou sombre, gardé sur l'appareil.
	Liste déroulante native : sur téléphone, le système ouvre son propre sélecteur (grand,
	accessible aux lecteurs d'écran) ; l'étiquette reste visible.
-->
<script lang="ts">
	import { THEME_PREFS, setThemePref, theme, type ThemePref } from '#lib/theme.svelte.ts';

	interface Props {
		/** Présentation compacte (barre de l'espace kiné). */
		compact?: boolean;
	}

	let { compact = false }: Props = $props();
	const uid = $props.id();
	const id = `theme-${uid}`;
</script>

<div class="theme-select" class:compact>
	<label for={id}><span aria-hidden="true">◐</span> Couleurs de l'écran</label>
	<select
		{id}
		value={theme.pref}
		onchange={(e) => setThemePref(e.currentTarget.value as ThemePref)}
	>
		{#each THEME_PREFS as option (option.value)}
			<option value={option.value}>{option.label}</option>
		{/each}
	</select>
</div>

<style>
	.theme-select {
		display: grid;
		gap: 0.3rem;
	}

	.compact {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;
		max-width: 100%;
	}

	.compact label {
		font-size: 0.9rem;
		white-space: nowrap;
	}

	/* Sur un téléphone étroit, la liste se resserre au lieu de pousser la page de côté. */
	.compact select {
		width: auto;
		max-width: 100%;
		min-width: 0;
		min-height: 40px;
		padding: 0.25rem 0.5rem;
	}
</style>
