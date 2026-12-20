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
	import AppMenu from '#lib/components/AppMenu.svelte';
	import TextScaleSelect from '#lib/components/TextScaleSelect.svelte';
	import ThemeSelect from '#lib/components/ThemeSelect.svelte';
	import VoiceGuideToggle from '#lib/components/VoiceGuideToggle.svelte';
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
			<span class="wordmark brand-name">
				<svg class="wordmark-k" viewBox="12 12 47 40" aria-hidden="true" focusable="false">
					<path class="stem" d="M12 52h10.5l8-40H20z" /><path
						class="arms"
						d="M55 7.5 32.5 32 55 56.5"
					/><circle class="joint" cx="32.5" cy="32" r="6.5" />
				</svg><span class="wordmark-rest" aria-hidden="true">inéSuivi</span><span class="sr-only">
					KinéSuivi
				</span>
			</span>
		</a>
		<AppMenu>
			<section class="menu-section" aria-labelledby="patient-settings-title">
				<h2 id="patient-settings-title">Réglages</h2>
				<TextScaleSelect />
				<ThemeSelect />
				<VoiceGuideToggle userId={data.user.id} />
			</section>
			<section class="menu-section" aria-labelledby="patient-account-title">
				<h2 id="patient-account-title">Mon compte</h2>
				<p class="small">Connecté : {data.user.name}</p>
				<button class="btn btn-secondary" type="button" onclick={logout}>Se déconnecter</button>
				<AppVersion />
			</section>
		</AppMenu>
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
</main>

<style>
	.top {
		position: relative; /* le panneau du menu se place sous la barre */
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

	/* Nom en titre : le K articulé est la première lettre (styles .wordmark d'app.css). */
	.brand-name {
		font-size: 1.35rem;
		color: var(--color-on-nav);
	}

	/* Menu à droite du logo (première ligne), puis rubriques et lecture facile : la barre reste
	   basse sur téléphone. Même ordre dans le code qu'à l'écran (ordre du clavier). */
	.top :global(.app-menu) {
		margin-left: auto;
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

	.menu-section {
		display: grid;
		gap: 0.75rem;
	}

	.menu-section + .menu-section {
		margin-top: 1rem;
		padding-top: 1rem;
		border-top: 1px solid var(--color-border);
	}

	.menu-section h2 {
		margin: 0;
		font-size: 1.1rem;
	}

	.menu-section p {
		margin: 0;
	}

	/* Dans le menu aussi, 48 px minimum (patients âgés). */
	.top :global(.btn) {
		min-height: var(--tap-min);
	}

	/* Espace patient (téléphone, personnes âgées) : même les boutons compacts font 48 px. */
	.patient :global(.btn-small) {
		min-height: var(--tap-min);
	}
</style>
