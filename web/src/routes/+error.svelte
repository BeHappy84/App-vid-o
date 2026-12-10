<script lang="ts">
	import { page } from '$app/state';
</script>

<svelte:head><title>Erreur — KinéSuivi</title></svelte:head>

<div class="wrap">
	<h1>{page.status === 404 ? 'Page introuvable' : 'Une erreur est survenue'}</h1>
	<p class="notice notice-error">
		<span aria-hidden="true">⚠️</span>
		{page.error?.message ?? 'Erreur inconnue.'}
	</p>
	<p class="row">
		<a class="btn" href="/">Retour à l'accueil</a>
		<button class="btn btn-secondary" type="button" onclick={() => location.reload()}>
			Réessayer
		</button>
	</p>
</div>

<style>
	.wrap {
		max-width: 40rem;
		margin: 2rem auto;
		padding: 0 calc(1rem + var(--safe-right)) 0 calc(1rem + var(--safe-left));
	}
</style>
