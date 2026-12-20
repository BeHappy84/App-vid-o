<script lang="ts">
	/**
	 * Bandeau de l'espace kiné : la mise à jour automatique du VPS n'a pas pu installer la
	 * dernière version (C12). Lu une fois à l'ouverture de l'espace kiné ; une erreur de lecture
	 * n'affiche rien (le bandeau n'est qu'une information).
	 */
	import { onMount } from 'svelte';
	import { pb } from '#lib/pocketbase.ts';
	import {
		parseUpdateStatus,
		updateStatusText,
		type UpdateStatusText
	} from '#lib/update-status.ts';

	let text = $state<UpdateStatusText | null>(null);

	onMount(() => {
		pb.send('/api/kinesuivi/update-status', { method: 'GET' }).then(
			(body: unknown) => {
				const s = parseUpdateStatus(body);
				text = s ? updateStatusText(s) : null;
			},
			() => (text = null)
		);
	});
</script>

{#if text}
	<section
		class="notice notice-warn update-status"
		role="status"
		aria-labelledby="update-status-title"
	>
		<p id="update-status-title">
			<strong><span class="icon" aria-hidden="true">⚠</span>{text.title}</strong>
		</p>
		{#each text.lines as line (line)}
			<p class="small">{line}</p>
		{/each}
	</section>
{/if}

<style>
	.update-status {
		margin-bottom: 1rem;
	}
	.icon {
		margin-right: 0.4em;
	}
	.update-status p {
		margin: 0.25rem 0;
	}
</style>
