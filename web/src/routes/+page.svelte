<script lang="ts">
	import { onMount } from 'svelte';
	import { checkServer, pbUrl, type ServerStatus } from '#lib/pocketbase.ts';
	import { platform } from '#lib/platform.ts';

	// `null` = vérification en cours.
	let status = $state<ServerStatus | null>(null);

	async function refresh() {
		status = null;
		status = await checkServer();
	}

	onMount(refresh);

	const platformLabel = { web: 'Navigateur (PWA)', android: 'App Android', ios: 'App iOS' };
</script>

<svelte:head>
	<title>KinéSuivi — Accueil</title>
</svelte:head>

<h1>KinéSuivi</h1>
<p class="lead">Suivi de rééducation entre kiné et patient.</p>

<section class="card" aria-live="polite" aria-labelledby="server-title">
	<h2 id="server-title">Connexion au serveur</h2>

	{#if status === null}
		<p class="status"><span aria-hidden="true">⏳</span> Vérification en cours…</p>
	{:else if status.state === 'ok'}
		<p class="status ok"><span aria-hidden="true">✅</span> Connecté à PocketBase</p>
	{:else}
		<p class="status ko"><span aria-hidden="true">❌</span> Serveur injoignable</p>
		<p class="hint">
			Vérifie que PocketBase est lancé (<code>pocketbase serve</code> dans le dossier
			<code>pb</code>) et que <code>PUBLIC_PB_URL</code> dans <code>web/.env</code> est correct.
		</p>
		<p class="detail">Détail technique : {status.error}</p>
	{/if}

	<dl>
		<dt>Adresse du serveur</dt>
		<dd><code>{pbUrl === '/' ? 'même origine que la page' : pbUrl}</code></dd>
		<dt>Plateforme</dt>
		<dd>{platformLabel[platform.name]}</dd>
	</dl>

	<button type="button" onclick={refresh} disabled={status === null}>Revérifier</button>
</section>

<style>
	.lead {
		color: var(--color-text-muted);
		font-size: 1.15rem;
	}

	.card {
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		padding: 1.25rem;
	}

	.card h2 {
		margin-top: 0;
		font-size: 1.25rem;
	}

	.status {
		font-weight: 600;
		font-size: 1.15rem;
	}

	/* La couleur complète le texte et l'icône, elle ne porte jamais l'info seule. */
	.ok {
		color: var(--color-ok);
	}

	.ko {
		color: var(--color-danger);
	}

	.detail {
		color: var(--color-text-muted);
		font-size: 0.9rem;
		word-break: break-word;
	}

	dl {
		display: grid;
		grid-template-columns: max-content 1fr;
		gap: 0.25rem 1rem;
	}

	dt {
		color: var(--color-text-muted);
	}

	dd {
		margin: 0;
		min-width: 0;
		overflow-wrap: anywhere; /* les longues URL passent à la ligne sur mobile */
	}

	button {
		padding: 0 1.5rem;
		border: none;
		border-radius: var(--radius);
		background: var(--color-primary);
		color: #fff;
		font-weight: 600;
		cursor: pointer;
	}

	button:hover:not(:disabled) {
		background: var(--color-primary-dark);
	}

	button:disabled {
		opacity: 0.6;
		cursor: progress;
	}
</style>
