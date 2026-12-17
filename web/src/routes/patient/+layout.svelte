<!--
	Espace patient : téléphone d'abord, gros boutons, une action principale par écran.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { auth } from '#lib/auth.svelte.ts';
	import { reminderSync } from '#lib/reminder-sync.ts';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// App native : reprogramme les rappels enregistrés (après une mise à jour de l'app…).
	onMount(() => {
		void reminderSync.resync();
	});

	const inSession = $derived(page.url.pathname.startsWith('/patient/seance'));

	function logout() {
		if (!confirm('Te déconnecter de KinéSuivi sur ce téléphone ?')) return;
		auth.logout();
		goto('/login', { replace: true });
	}
</script>

{#if !inSession}
	<header class="top">
		<a class="brand" href="/patient">KinéSuivi</a>
		<nav aria-label="Menu patient">
			<a href="/patient" aria-current={page.url.pathname === '/patient' ? 'page' : undefined}>
				Accueil
			</a>
			<a
				href="/patient/historique"
				aria-current={page.url.pathname === '/patient/historique' ? 'page' : undefined}
			>
				Historique
			</a>
			{#if reminderSync.available}
				<a
					href="/patient/rappels"
					aria-current={page.url.pathname === '/patient/rappels' ? 'page' : undefined}
				>
					Rappels
				</a>
			{/if}
		</nav>
	</header>
{/if}

<main class="patient">
	{@render children()}

	{#if !inSession}
		<footer class="foot">
			<span class="muted small">Connecté : {data.user.name}</span>
			<button class="btn btn-secondary btn-small" type="button" onclick={logout}>
				Se déconnecter
			</button>
		</footer>
	{/if}
</main>

<style>
	.top {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 0.75rem;
		flex-wrap: wrap;
		padding: 0.5rem calc(1rem + var(--safe-right)) 0.5rem calc(1rem + var(--safe-left));
		background: var(--color-surface);
		border-bottom: 1px solid var(--color-border);
	}

	.brand {
		display: inline-flex;
		align-items: center;
		min-height: var(--tap-min);
		font-weight: 800;
		font-size: 1.2rem;
		color: var(--color-primary-dark);
		text-decoration: none;
	}

	nav {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
	}

	nav a {
		display: inline-flex;
		align-items: center;
		min-height: var(--tap-min);
		padding: 0 0.9rem;
		border-radius: 10px;
		font-weight: 600;
		color: var(--color-text);
		text-decoration: none;
	}

	/* Page en cours : souligné épais + fond, pas seulement la couleur. */
	nav a[aria-current='page'] {
		background: #e3eff3;
		box-shadow: inset 0 -3px 0 var(--color-primary);
		color: var(--color-primary-dark);
	}

	.patient {
		max-width: 34rem;
		margin: 0 auto;
		padding: 1rem calc(1rem + var(--safe-right)) calc(2rem + var(--safe-bottom))
			calc(1rem + var(--safe-left));
		font-size: 1.0625rem;
	}

	.foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 1rem;
		flex-wrap: wrap;
		margin-top: 2.5rem;
		padding-top: 1rem;
		border-top: 1px solid var(--color-border);
	}

	/* Espace patient (téléphone, personnes âgées) : même les boutons compacts font 48 px. */
	.patient :global(.btn-small) {
		min-height: var(--tap-min);
	}
</style>
