<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { auth } from '#lib/auth.svelte.ts';
	import ThemeSelect from '#lib/components/ThemeSelect.svelte';
	import UpdateStatusBanner from '#lib/components/UpdateStatusBanner.svelte';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();

	const links = [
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
			match: (p: string) => p.startsWith('/kine/modeles')
		}
	];

	function logout() {
		auth.logout();
		goto('/login');
	}
</script>

<header class="topbar espace-kine on-nav">
	<nav aria-label="Navigation principale">
		<a class="brand" href="/kine">
			<img class="logo" src="/favicon.svg" alt="" width="32" height="32" /><span class="brand-name">
				KinéSuivi
			</span>
		</a>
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
	<div class="who">
		<ThemeSelect compact />
		<span class="muted small">{data.user.name}</span>
		<button class="btn btn-secondary btn-small" type="button" onclick={logout}>
			Se déconnecter
		</button>
	</div>
</header>

<main class="container espace-kine">
	<UpdateStatusBanner />
	{@render children()}
</main>

<style>
	.topbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1.5rem;
		padding: 0.5rem calc(1rem + var(--safe-right)) 0.5rem calc(1rem + var(--safe-left));
		background: var(--color-nav);
		border-bottom: 1px solid var(--color-border);
	}

	nav {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem 1.5rem;
		flex: 1;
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
		font-size: 1.2rem;
		text-transform: uppercase;
		letter-spacing: var(--letter-spacing-caps);
		display: inline-block;
		transform: skewX(-10deg);
	}

	ul {
		display: flex;
		gap: 0.25rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}

	ul a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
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

	.who {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.75rem;
		min-width: 0;
		max-width: 100%;
	}

	.container {
		max-width: 75rem;
		margin: 0 auto;
		padding: 1.5rem calc(1rem + var(--safe-right)) calc(3rem + var(--safe-bottom))
			calc(1rem + var(--safe-left));
	}
</style>
