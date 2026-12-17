<!--
	Pictogramme d'une rubrique en lecture facile (tâche B8) : toujours décoratif (aria-hidden),
	le titre écrit à côté porte le sens. Traits épais, une seule couleur (celle du texte) :
	lisible en noir et blanc et pour les personnes qui distinguent mal les couleurs.
-->
<script lang="ts">
	import type { EasyKind } from '#lib/easy-read.ts';

	let { kind }: { kind: EasyKind } = $props();
</script>

<svg
	class="easy-icon"
	viewBox="0 0 48 48"
	width="44"
	height="44"
	aria-hidden="true"
	focusable="false"
	fill="none"
	stroke="currentColor"
	stroke-width="3.5"
	stroke-linecap="round"
	stroke-linejoin="round"
>
	{#if kind === 'start'}
		<!-- Silhouette immobile, pieds posés sur le sol -->
		<circle cx="24" cy="9" r="5" />
		<path d="M24 15v15M14 21l10 3 10-3M24 30l-6 12M24 30l6 12M8 44h32" />
	{:else if kind === 'move'}
		<!-- Flèche courbe : le mouvement -->
		<path d="M10 34c0-12 8-22 22-22" />
		<path d="M26 6l7 6-7 6" />
		<path d="M14 42h22" stroke-dasharray="2 6" />
	{:else if kind === 'breath'}
		<!-- Souffle : trois lignes d'air -->
		<path d="M6 16h22a6 6 0 1 0-6-6" />
		<path d="M6 26h32a6 6 0 1 1-6 6" />
		<path d="M6 36h14" />
	{:else}
		<!-- Panneau « attention » -->
		<path d="M24 5L44 41H4z" />
		<path d="M24 18v11" />
		<circle cx="24" cy="35" r="1.2" fill="currentColor" />
	{/if}
</svg>

<style>
	.easy-icon {
		flex: none;
	}
</style>
