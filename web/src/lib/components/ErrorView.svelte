<!--
	Contenu d'une page d'erreur. Le cadre (<main> ou non) dépend de l'endroit : à la racine, la
	page n'a pas d'autre <main> ; dans l'espace kiné ou patient, la mise en page en a déjà un
	(un seul <main> par page : WCAG 1.3.1, règle axe « landmark-one-main »).
-->
<script lang="ts">
	import { page } from '$app/state';
</script>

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
