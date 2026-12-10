<!-- Barre d'actions des pages imprimables (masquée sur le papier). -->
<script lang="ts">
	import { platform } from '#lib/platform.ts';

	let { back }: { back: string } = $props();
</script>

<div class="bar no-print">
	<a class="btn btn-secondary" href={back}>← Retour à la fiche</a>
	{#if platform.canPrint}
		<button class="btn" type="button" onclick={() => platform.print()}>
			<span aria-hidden="true">🖨</span>&nbsp;Imprimer ou enregistrer en PDF
		</button>
	{:else}
		<p class="muted small">
			L’impression n’est pas disponible dans l’app : ouvre cette page dans un navigateur.
		</p>
	{/if}
</div>

<style>
	.bar {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: center;
		margin-bottom: 1.5rem;
	}
</style>
