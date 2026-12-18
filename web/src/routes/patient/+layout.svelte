<!--
	Espace patient : téléphone d'abord, gros boutons, une action principale par écran.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount, untrack } from 'svelte';
	import { auth } from '#lib/auth.svelte.ts';
	import {
		easyRead,
		loadEasyRead,
		loadVoiceGuide,
		setEasyRead
	} from '#lib/display-prefs.svelte.ts';
	import { reminderSync } from '#lib/reminder-sync.ts';
	import ThemeSelect from '#lib/components/ThemeSelect.svelte';
	import AppVersion from '#lib/components/AppVersion.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// App native : reprogramme les rappels enregistrés (après une mise à jour de l'app…).
	onMount(() => {
		void reminderSync.resync();
	});

	// Lecture facile (B8) : réglage de ce patient sur ce téléphone ; agrandit tout le texte
	// (classe sur <html>, les tailles sont en rem) et simplifie les consignes de séance.
	untrack(() => {
		loadEasyRead(data.user.id);
		loadVoiceGuide(data.user.id); // guide vocal de séance (B3)
	});
	$effect(() => {
		const root = document.documentElement;
		root.classList.toggle('easy-read', easyRead.on);
		return () => root.classList.remove('easy-read');
	});

	const inSession = $derived(page.url.pathname.startsWith('/patient/seance'));

	function logout() {
		if (!confirm('Te déconnecter de KinéSuivi sur ce téléphone ?')) return;
		auth.logout();
		goto('/login', { replace: true });
	}
</script>

{#if !inSession}
	<header class="top on-nav">
		<a class="brand" href="/patient">
			<img class="logo" src="/favicon.svg" alt="" width="36" height="36" /><span class="brand-name">
				KinéSuivi
			</span>
		</a>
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
		<button
			class="easy-toggle"
			type="button"
			aria-pressed={easyRead.on}
			onclick={() => setEasyRead(data.user.id, !easyRead.on)}
		>
			<span aria-hidden="true" class="aa">Aa</span>
			Lecture facile
			<span class="state">{easyRead.on ? 'activée' : 'désactivée'}</span>
		</button>
	</header>
{/if}

<main class="patient">
	{@render children()}

	{#if !inSession}
		<footer class="foot">
			<ThemeSelect />
			<span class="muted small">Connecté : {data.user.name}</span>
			<button class="btn btn-secondary btn-small" type="button" onclick={logout}>
				Se déconnecter
			</button>
			<AppVersion />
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
		background: var(--color-nav);
		border-bottom: 1px solid var(--color-border);
	}

	/* Logo + nom en capitales condensées inclinées (charte Club, élan) ; blanc sur la barre
	   anthracite dans les deux thèmes. */
	.brand {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: var(--tap-min);
		color: var(--color-on-nav);
		text-decoration: none;
	}

	.brand-name {
		font-family: var(--font-display);
		font-stretch: var(--font-display-stretch);
		font-weight: 850;
		font-size: 1.35rem;
		text-transform: uppercase;
		letter-spacing: var(--letter-spacing-caps);
		display: inline-block;
		transform: skewX(-10deg);
	}

	nav {
		display: flex;
		flex-wrap: wrap; /* grande police (ou 3 liens dans l'app) : à la ligne, pas de débordement */
		gap: 0.25rem;
	}

	nav a {
		display: inline-flex;
		align-items: center;
		min-height: var(--tap-min);
		padding: 0 0.9rem;
		border-radius: var(--radius);
		font-weight: 600;
		color: var(--color-text);
		text-decoration: none;
	}

	/* Page en cours : souligné épais + fond, pas seulement la couleur. */
	nav a[aria-current='page'] {
		background: var(--color-primary-soft);
		box-shadow: inset 0 -3px 0 var(--color-primary);
		color: var(--color-primary-dark);
	}

	/* Interrupteur « Lecture facile » : l'état est écrit (activée / désactivée), pas seulement
	   montré par la couleur. */
	.easy-toggle {
		display: inline-flex;
		align-items: center;
		flex-wrap: wrap;
		gap: 0.4rem;
		min-height: var(--tap-min);
		padding: 0.25rem 0.8rem;
		border: 2px solid var(--color-primary);
		border-radius: 10px;
		background: var(--color-surface);
		color: var(--color-primary-dark);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.easy-toggle[aria-pressed='true'] {
		background: var(--color-primary);
		color: var(--color-on-primary);
	}

	.easy-toggle .aa {
		font-size: 1.2em;
		font-weight: 800;
	}

	.easy-toggle .state {
		font-weight: 400;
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
