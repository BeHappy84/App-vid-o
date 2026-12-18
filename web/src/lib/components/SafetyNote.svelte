<!--
	Consigne de sécurité écrite par le kiné (A14), montrée telle quelle au patient au début et à
	la fin de la séance. Encadré à bord épais + pictogramme + titre écrit : l'importance ne
	repose pas sur la couleur.
-->
<script lang="ts">
	interface Props {
		note: string;
	}

	let { note }: Props = $props();
</script>

{#if note.trim()}
	<aside class="safety" aria-label="Consigne de sécurité de ton kiné">
		<p class="title"><span aria-hidden="true">⚠️</span> Consigne de ton kiné</p>
		<p class="text">{note}</p>
	</aside>
{/if}

<style>
	.safety {
		border: 3px solid var(--color-warn-line);
		background: var(--color-warn-soft);
		color: var(--color-warn-text);
		border-radius: var(--radius, 10px);
		padding: 0.75rem 1rem;
	}

	.title {
		margin: 0 0 0.25rem;
		font-weight: 700;
	}

	.text {
		margin: 0;
		white-space: pre-line;
		font-size: 1.05rem;
	}
</style>
