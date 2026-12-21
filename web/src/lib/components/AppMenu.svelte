<!--
	Menu déroulant de la barre du haut (demande de Nathan du 20/12/2026 : « ranger » réglages et
	rubriques). Modèle « disclosure » du W3C (APG, Disclosure Navigation Menu) plutôt qu'un
	role="menu" : un bouton qui ouvre un panneau de liens et de réglages ordinaires, que les
	lecteurs d'écran et le clavier parcourent sans mode spécial.
	- bouton avec aria-expanded / aria-controls, libellé écrit (« Menu »), 48 px minimum ;
	- Échap ferme et rend le focus au bouton ; un toucher ou un clic hors du panneau ferme ;
	  changer de page ferme ;
	- à l'ouverture, le focus va au premier élément du panneau ;
	- panneau posé sous la barre, jamais plus large que l'écran (zones sûres comprises), qui
	  défile en lui-même s'il est plus haut que l'écran : la page ne bouge pas (C16).
-->
<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { tick, type Snippet } from 'svelte';

	interface Props {
		/** Contenu du panneau (liens, réglages, déconnexion). */
		children: Snippet;
		/** Nom du panneau pour les lecteurs d'écran. */
		label?: string;
	}

	let { children, label = 'Menu' }: Props = $props();
	const uid = $props.id();
	const panelId = `app-menu-${uid}`;
	let open = $state(false);
	let root = $state<HTMLDivElement>();
	let button = $state<HTMLButtonElement>();
	let panel = $state<HTMLDivElement>();

	async function toggle() {
		open = !open;
		if (open) {
			await tick();
			panel
				?.querySelector<HTMLElement>(
					'a[href], button, select, input, [tabindex]:not([tabindex="-1"])'
				)
				?.focus();
		}
	}

	function close(returnFocus: boolean) {
		if (!open) return;
		open = false;
		if (returnFocus) button?.focus();
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && open) {
			event.preventDefault();
			close(true);
		}
	}

	function onPointerDown(event: PointerEvent) {
		if (open && root && !root.contains(event.target as Node)) close(false);
	}

	// Le focus quitte le menu (Tab après le dernier élément) : on ferme, sans le reprendre.
	function onFocusOut(event: FocusEvent) {
		const next = event.relatedTarget as Node | null;
		if (open && next && root && !root.contains(next)) close(false);
	}

	afterNavigate(() => close(false));
</script>

<svelte:document onkeydown={onKeydown} onpointerdown={onPointerDown} />

<div class="app-menu" bind:this={root} onfocusout={onFocusOut}>
	<button
		bind:this={button}
		class="menu-button"
		type="button"
		aria-expanded={open}
		aria-controls={panelId}
		onclick={toggle}
	>
		<span class="icon" aria-hidden="true">{open ? '✕' : '☰'}</span>
		{label}
	</button>
	<div id={panelId} class="panel" bind:this={panel} hidden={!open}>
		{@render children()}
	</div>
</div>

<style>
	.app-menu {
		position: static;
	}

	.menu-button {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		min-height: var(--tap-min);
		min-width: var(--tap-min);
		padding: 0 0.9rem;
		border: 2px solid var(--color-on-nav);
		border-radius: var(--radius);
		background: transparent;
		color: var(--color-on-nav);
		font-weight: 700;
		cursor: pointer;
	}

	.menu-button[aria-expanded='true'] {
		background: var(--color-on-nav);
		color: var(--color-nav);
	}

	.icon {
		font-size: 1.2em;
		line-height: 1;
	}

	/* Sous la barre, collé à droite (zone sûre comprise), jamais plus large ni plus haut que
	   l'écran : il défile en lui-même et ne fait pas défiler la page derrière. */
	.panel {
		position: absolute;
		z-index: 50;
		top: 100%;
		right: calc(0.5rem + var(--safe-right));
		width: min(24rem, calc(100vw - 1rem - var(--safe-left) - var(--safe-right)));
		max-height: calc(100dvh - 8rem - var(--safe-bottom));
		overflow-y: auto;
		overscroll-behavior: contain;
		margin-top: 0.25rem;
		padding: 1rem;
		/* Fond plus clair que la page et liseré orange : le menu se détache nettement de ce qui
		   est derrière (demande de Nathan, 21/12). */
		border: 2px solid var(--color-primary);
		border-radius: var(--radius);
		background: var(--color-surface-alt);
		color: var(--color-text);
		box-shadow: 0 0.5rem 1.5rem rgb(0 0 0 / 0.35);
	}

	.panel[hidden] {
		display: none;
	}
</style>
