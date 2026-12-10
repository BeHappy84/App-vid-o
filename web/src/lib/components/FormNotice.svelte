<!-- Message d'erreur général d'un formulaire (annoncé aux lecteurs d'écran). -->
<script lang="ts">
	let { message }: { message: string | null | undefined } = $props();
</script>

{#if message}
	<p class="notice notice-error" role="alert"><span aria-hidden="true">⚠️</span> {message}</p>
{/if}
