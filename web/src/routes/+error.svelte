<script lang="ts">
	import ErrorView from '#lib/components/ErrorView.svelte';
</script>

<svelte:head><title>Erreur — KinéSuivi</title></svelte:head>

<main class="wrap">
	<ErrorView />
</main>

<style>
	.wrap {
		max-width: 40rem;
		margin: 2rem auto;
		padding: 0 calc(1rem + var(--safe-right)) 0 calc(1rem + var(--safe-left));
	}
</style>
