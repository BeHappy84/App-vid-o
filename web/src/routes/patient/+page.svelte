<script lang="ts">
	import { goto } from '$app/navigation';
	import { auth } from '#lib/auth.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	function logout() {
		auth.logout();
		goto('/login');
	}
</script>

<svelte:head><title>Mon espace — KinéSuivi</title></svelte:head>

<div class="wrap stack">
	<h1>Bonjour {data.user.name} !</h1>
	<p class="notice notice-info">
		Ton espace patient (programme du jour, séances) arrive dans une prochaine étape.
	</p>
	<button class="btn btn-secondary" type="button" onclick={logout}>Se déconnecter</button>
</div>

<style>
	.wrap {
		max-width: 32rem;
		margin: 2rem auto;
		padding: 0 calc(1rem + var(--safe-right)) calc(2rem + var(--safe-bottom))
			calc(1rem + var(--safe-left));
	}
</style>
