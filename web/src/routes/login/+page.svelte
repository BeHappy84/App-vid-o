<script lang="ts">
	import AppVersion from '#lib/components/AppVersion.svelte';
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
		if (auth.user) return goto(homeFor(auth.user.role), { replace: true });
		server = await checkServer();
	});

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		error = null;
		try {
			// Les identifiants sont en minuscules : « Leo » doit marcher comme « leo ».
			const identity = email.includes('@') ? email.trim() : email.trim().toLowerCase();
			const user = await auth.login(identity, password);
			const target = safeRedirect(page.url.searchParams.get('redirect'));
			await goto(target ?? homeFor(user.role), { replace: true });
		} catch (err) {
			error =
				err instanceof ClientResponseError && err.status === 400
					? 'Identifiant ou mot de passe incorrect.'
					: toFormError(err).message;
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Connexion — KinéSuivi</title></svelte:head>

<main class="wrap">
	<header class="hero">
		<div class="hero-title">
			<h1 class="hero-name">
				<span class="wordmark">
					<svg class="wordmark-k" viewBox="12 12 47 40" aria-hidden="true" focusable="false">
						<path class="stem" d="M12 52h10.5l8-40H20z" /><path
							class="arms"
							d="M55 7.5 32.5 32 55 56.5"
						/><circle class="joint" cx="32.5" cy="32" r="6.5" />
					</svg><span class="wordmark-rest" aria-hidden="true">inéSuivi</span><span class="sr-only">
						KinéSuivi
					</span>
				</span>
			</h1>
		</div>
		<p class="tagline">Tes exercices de rééducation, pas à pas, suivis par ton kiné.</p>
	</header>

	<form class="card stack login" onsubmit={submit} novalidate>
		<h2>Connexion</h2>
		<FormNotice message={error} />
		<div>
			<label for="email">Identifiant ou adresse e-mail</label>
			<input
				id="email"
				type="text"
				autocomplete="username"
				autocapitalize="none"
				spellcheck="false"
				required
				bind:value={email}
			/>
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
		<button class="btn btn-big" type="submit" disabled={busy || !email || !password}>
			{busy ? 'Connexion…' : 'Se connecter'}
		</button>
	</form>

	{#if server?.state === 'unreachable'}
		<p class="notice notice-warn">
			<span aria-hidden="true">⚠️</span> Le serveur ne répond pas ({server.url}). Vérifie que
			PocketBase est lancé.
		</p>
	{/if}

	<section class="card stack first-time">
		<h2>Première connexion ?</h2>
		<p>Ton kiné t'a donné un code de 8 caractères : il te permet de créer ton compte.</p>
		<a class="btn btn-secondary" href="/activer">J'ai un code</a>
		<p class="muted small">
			Mot de passe oublié ? Demande un nouveau code à ton kiné, puis clique sur « J'ai un code ».
		</p>
	</section>

	<AppVersion />
</main>

<style>
	.wrap {
		max-width: 28rem;
		margin: 1.5rem auto 2rem;
		padding: 0 calc(1rem + var(--safe-right)) calc(2rem + var(--safe-bottom))
			calc(1rem + var(--safe-left));
	}

	/* Tablette et ordinateur : le bloc descend vers le centre de l'écran. */
	@media (min-width: 40rem) and (min-height: 50rem) {
		.wrap {
			margin-top: 10vh;
		}
	}

	/* En-tête : nom (K articulé en première lettre) en italique (élan), une barre orange en diagonale qui file vers la
	   droite. Rien n'est porté par la couleur : c'est du décor. */
	.hero {
		position: relative;
		margin-bottom: 1.5rem;
		padding-bottom: 1.25rem;
	}

	.hero-title {
		display: flex;
		align-items: center;
		gap: 0.75rem;
	}

	.hero::after {
		content: '';
		position: absolute;
		left: 0;
		bottom: 0;
		width: 100%;
		height: 0.375rem;
		background: linear-gradient(
			90deg,
			var(--color-primary) 0 40%,
			transparent 40% 44%,
			var(--color-primary) 44% 56%,
			transparent 56% 60%,
			var(--color-primary) 60% 64%,
			transparent 64%
		);
		transform: skewX(-24deg);
		transform-origin: left;
	}

	/* Nom en titre : le K articulé est la première lettre (styles .wordmark d'app.css). */
	.hero-name {
		margin: 0;
		font-size: clamp(2.25rem, 11vw, 3.25rem);
		line-height: 1;
	}

	.tagline {
		margin: 0.75rem 0 0;
		font-size: var(--font-size-lg);
		color: var(--color-text-muted);
		line-height: 1.35;
	}

	.login {
		border-top: var(--accent-bar) solid var(--color-primary);
	}

	.btn-big {
		min-height: var(--tap-primary);
		font-size: var(--font-size-lg);
	}

	h2 {
		margin: 0;
	}

	.btn {
		width: 100%;
	}

	.first-time {
		margin-top: 1.5rem;
	}

	.first-time p {
		margin: 0;
	}

	.first-time h2 {
		margin-bottom: 0.25rem;
	}
</style>
