<!-- Erreur sous un champ ; `id` sert à le relier au champ via aria-describedby. -->
<script lang="ts">
	let { id, message }: { id: string; message: string | undefined } = $props();
</script>

{#if message}
	<span {id} class="field-error"><span aria-hidden="true">⚠️</span> {message}</span>
{/if}

<style>
	.field-error {
		display: block;
		margin-top: 0.25rem;
		color: var(--color-danger);
		font-size: 0.9rem;
		font-weight: 600;
	}
</style>
