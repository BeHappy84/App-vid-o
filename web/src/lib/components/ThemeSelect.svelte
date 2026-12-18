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
		align-items: center;
		gap: 0.5rem;
	}

	.compact label {
		font-size: 0.9rem;
		white-space: nowrap;
	}

	.compact select {
		width: auto;
		min-height: 40px;
		padding: 0.25rem 0.5rem;
	}
</style>
