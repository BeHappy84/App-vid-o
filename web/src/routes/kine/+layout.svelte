<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { auth } from '#lib/auth.svelte.ts';
	import AppMenu from '#lib/components/AppMenu.svelte';
	import AppVersion from '#lib/components/AppVersion.svelte';
	import TextScaleSelect from '#lib/components/TextScaleSelect.svelte';
	import ThemeSelect from '#lib/components/ThemeSelect.svelte';
	import UpdateStatusBanner from '#lib/components/UpdateStatusBanner.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	// Fiche d'une routine d'étirement (D17) : chargée avec la page, catégorie « souplesse ».
	const routinePage = $derived(page.data.template?.category === 'souplesse');
	const links = $derived([
		{
			href: '/kine',
			label: 'Tableau de bord',
			match: (p: string) =>
				p === '/kine' || p.startsWith('/kine/patients') || p.startsWith('/kine/programs')
		},
		{
			href: '/kine/library',
			label: 'Bibliothèque',
			match: (p: string) => p.startsWith('/kine/library')
		},
		{
			href: '/kine/modeles',
			label: 'Modèles',
			// Une routine d'étirement s'ouvre aussi dans /kine/modeles/<id> : rubrique « Étirements ».
			match: (p: string) => p.startsWith('/kine/modeles') && !routinePage
		},
		{
			href: '/kine/etirements',
			label: 'Étirements',
			match: (p: string) => p.startsWith('/kine/etirements') || routinePage
		},
		{
			href: '/kine/tests',
			label: 'Tests',
			match: (p: string) => p.startsWith('/kine/tests')
		}
	]);

	function logout() {
		auth.logout();
		goto('/login');
	}
</script>

<header class="topbar espace-kine on-nav">
	<a class="brand" href="/kine">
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
	<!-- Rubriques visibles dans la barre sur tablette et ordinateur ; sur téléphone, elles sont
	     rangées dans le menu (la barre tient sur une ligne). -->
	<nav class="inline-nav" aria-label="Navigation principale">
		<ul>
			{#each links as link (link.href)}
				<li>
					<a href={link.href} aria-current={link.match(page.url.pathname) ? 'page' : undefined}>
						{link.label}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
	<AppMenu>
		<nav class="menu-nav" aria-label="Rubriques">
			<ul>
				{#each links as link (link.href)}
					<li>
						<a href={link.href} aria-current={link.match(page.url.pathname) ? 'page' : undefined}>
							{link.label}
						</a>
					</li>
				{/each}
				<li><a href="/kine/patients/new">+ Nouveau patient</a></li>
			</ul>
		</nav>
		<section class="menu-section" aria-labelledby="kine-settings-title">
			<h2 id="kine-settings-title">Réglages de cet appareil</h2>
			<ThemeSelect />
			<TextScaleSelect />
		</section>
		<section class="menu-section" aria-labelledby="kine-account-title">
			<h2 id="kine-account-title">Compte</h2>
			<p class="small">Connecté : {data.user.name}</p>
			<button class="btn btn-secondary" type="button" onclick={logout}>Se déconnecter</button>
			<AppVersion />
		</section>
	</AppMenu>
</header>

<main class="container espace-kine">
	<UpdateStatusBanner />
	{@render children()}
</main>

<style>
	.topbar {
		position: relative; /* le panneau du menu se place sous la barre */
		display: flex;
		align-items: center;
		gap: 0.5rem 1.5rem;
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
		font-size: 1.2rem;
		color: var(--color-on-nav);
	}

	.inline-nav {
		flex: 1;
		min-width: 0;
	}

	.topbar :global(.app-menu) {
		margin-left: auto;
	}

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}

	ul a {
		display: inline-flex;
		align-items: center;
		min-height: var(--tap-min);
		padding: 0 0.85rem;
		border-radius: var(--radius);
		color: var(--color-text);
		text-decoration: none;
		font-weight: 600;
	}

	ul a:hover {
		background: var(--color-surface-alt);
	}

	/* Page courante : soulignée (pas seulement colorée). */
	ul a[aria-current='page'] {
		color: var(--color-primary-dark);
		box-shadow: inset 0 -3px 0 var(--color-primary);
	}

	/* Téléphone : rubriques dans le menu seulement ; plus large : dans la barre (et le menu). */
	@media (max-width: 47.99rem) {
		.inline-nav {
			display: none;
		}
	}

	.menu-nav ul {
		flex-direction: column;
	}

	.menu-nav a {
		display: flex;
	}

	.menu-section {
		display: grid;
		gap: 0.75rem;
		margin-top: 1rem;
		padding-top: 1rem;
		border-top: 1px solid var(--color-border);
	}

	.menu-section h2 {
		margin: 0;
		font-size: 1rem;
	}

	.menu-section p {
		margin: 0;
	}

	.container {
		max-width: 75rem;
		margin: 0 auto;
		padding: 1.5rem calc(1rem + var(--safe-right)) calc(3rem + var(--safe-bottom))
			calc(1rem + var(--safe-left));
	}
</style>
