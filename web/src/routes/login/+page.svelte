<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { auth, homeFor, safeRedirect } from '#lib/auth.svelte.ts';
	import FormNotice from '#lib/components/FormNotice.svelte';
	import { toFormError } from '#lib/errors.ts';
	import { checkServer, type ServerStatus } from '#lib/pocketbase.ts';
	import { ClientResponseError } from 'pocketbase';

	let email = $state('');
	let password = $state('');
	let busy = $state(false);
	let error = $state<string | null>(null);
	let server = $state<ServerStatus | null>(null);

	onMount(async () => {
		// Déjà connecté : on file directement dans son espace.
		if (auth.user) return goto(homeFor(auth.user.role), { replaceState: true });
		server = await checkServer();
	});

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		error = null;
		try {
			const user = await auth.login(email.trim(), password);
			const target = safeRedirect(page.url.searchParams.get('redirect'));
			await goto(target ?? homeFor(user.role), { replaceState: true });
		} catch (err) {
			error =
				err instanceof ClientResponseError && err.status === 400
					? 'E-mail ou mot de passe incorrect.'
					: toFormError(err).message;
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Connexion — KinéSuivi</title></svelte:head>

<div class="wrap">
	<h1>KinéSuivi</h1>
	<p class="muted">Suivi de rééducation entre kiné et patient.</p>

	<form class="card stack" onsubmit={submit} novalidate>
		<h2>Connexion</h2>
		<FormNotice message={error} />
		<div>
			<label for="email">Adresse e-mail</label>
			<input id="email" type="email" autocomplete="username" required bind:value={email} />
		</div>
		<div>
			<label for="password">Mot de passe</label>
			<input
				id="password"
				type="password"
				autocomplete="current-password"
				required
				bind:value={password}
			/>
		</div>
		<button class="btn" type="submit" disabled={busy || !email || !password}>
			{busy ? 'Connexion…' : 'Se connecter'}
		</button>
	</form>

	{#if server?.state === 'unreachable'}
		<p class="notice notice-warn">
			<span aria-hidden="true">⚠️</span> Le serveur ne répond pas ({server.url}). Vérifie que
			PocketBase est lancé.
		</p>
	{/if}

	<p class="muted small">
		Patient avec un code d'invitation : l'activation du compte arrive bientôt (phase 4).
	</p>
</div>

<style>
	.wrap {
		max-width: 26rem;
		margin: 2rem auto;
		padding: 0 calc(1rem + var(--safe-right)) calc(2rem + var(--safe-bottom))
			calc(1rem + var(--safe-left));
	}

	h1 {
		margin-bottom: 0.25rem;
	}

	h2 {
		margin: 0;
	}

	.btn {
		width: 100%;
	}
</style>
