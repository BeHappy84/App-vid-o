<!--
	Activation du compte patient avec le code donné par le kiné (aucun e-mail).
	1. Le patient saisit le code.
	2. Il choisit son identifiant et son mot de passe (ou seulement un nouveau mot de passe
	   s'il a déjà un compte : « mot de passe oublié »).
	3. Il est connecté ; on lui rappelle son identifiant en grand.
-->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { untrack } from 'svelte';
	import FieldError from '#lib/components/FieldError.svelte';
	import FormNotice from '#lib/components/FormNotice.svelte';
	import { activate, checkCode, type CodeInfo } from '#lib/activation.ts';
	import { suggestUsername, USERNAME_PATTERN } from '#lib/activation-rules.ts';
	import { toFormError } from '#lib/errors.ts';

	let code = $state(untrack(() => page.url.searchParams.get('code') ?? ''));
	let info = $state<CodeInfo | null>(null);
	let username = $state('');
	let password = $state('');
	let passwordConfirm = $state('');
	let showPassword = $state(false);
	let done = $state<{ username: string; firstName: string; reset: boolean } | null>(null);

	let busy = $state(false);
	let error = $state<string | null>(null);
	let fields = $state<Record<string, string>>({});

	const usernameHint = $derived(
		username && !USERNAME_PATTERN.test(username.trim().toLowerCase())
			? 'De 3 à 30 caractères : lettres sans accent, chiffres, point, tiret ou tiret bas.'
			: null
	);

	async function submitCode(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		error = null;
		fields = {};
		try {
			info = await checkCode(code);
			username = info.hasAccount ? '' : suggestUsername(info.firstName);
		} catch (err) {
			const e = toFormError(err);
			error = e.fields.code ?? e.message;
		} finally {
			busy = false;
		}
	}

	async function submitAccount(event: SubmitEvent) {
		event.preventDefault();
		if (!info) return;
		busy = true;
		error = null;
		fields = {};
		try {
			const user = await activate({ code, username, password, passwordConfirm });
			done = {
				username: String(user.username ?? ''),
				firstName: info.firstName,
				reset: info.hasAccount
			};
		} catch (err) {
			const e = toFormError(err);
			fields = e.fields;
			error = e.fields.code ?? e.message;
			if (e.fields.code) info = null; // code devenu invalide : on revient à l'étape 1
		} finally {
			busy = false;
		}
	}
</script>

<svelte:head><title>Activer mon compte — KinéSuivi</title></svelte:head>

<main class="wrap stack">
	{#if done}
		<h1>{done.reset ? 'Mot de passe changé' : `Bienvenue ${done.firstName} !`}</h1>
		<div class="card stack">
			<p>Ton compte est prêt. Pour te reconnecter plus tard, utilise :</p>
			<p class="muted small">Ton identifiant</p>
			<p class="big-id">{done.username}</p>
			<p>et le mot de passe que tu viens de choisir.</p>
			<p class="notice notice-info">
				<span aria-hidden="true">✍️</span> Note ton identifiant quelque part. Si tu l'oublies, ton kiné
				le retrouve sur ta fiche.
			</p>
			<button class="btn big" type="button" onclick={() => goto('/patient', { replace: true })}>
				Aller à mon espace
			</button>
		</div>
	{:else if !info}
		<h1>Activer mon compte</h1>
		<form class="card stack" onsubmit={submitCode} novalidate>
			<p>
				Entre le code que ton kiné t'a donné (8 caractères, par exemple <code>ABCD EFGH</code>).
			</p>
			<FormNotice message={error} />
			<div>
				<label for="code">Code d'invitation</label>
				<input
					id="code"
					class="code-input"
					type="text"
					inputmode="text"
					autocomplete="one-time-code"
					autocapitalize="characters"
					spellcheck="false"
					maxlength="12"
					required
					bind:value={code}
				/>
			</div>
			<button class="btn big" type="submit" disabled={busy || code.trim().length < 8}>
				{busy ? 'Vérification…' : 'Continuer'}
			</button>
		</form>
		<p class="small"><a href="/login">J'ai déjà un compte : me connecter</a></p>
	{:else}
		<h1>
			{info.hasAccount ? 'Nouveau mot de passe' : `Bonjour ${info.firstName} !`}
		</h1>
		<form class="card stack" onsubmit={submitAccount} novalidate>
			<FormNotice message={error} />
			{#if info.hasAccount}
				<p>
					Tu as déjà un compte. Ton identifiant : <strong>{info.username}</strong>. Choisis un
					nouveau mot de passe.
				</p>
			{:else}
				<p>Choisis ton identifiant et ton mot de passe. Tu en auras besoin pour te reconnecter.</p>
				<div>
					<label for="username">Identifiant</label>
					<input
						id="username"
						type="text"
						autocomplete="username"
						autocapitalize="none"
						spellcheck="false"
						maxlength="30"
						required
						bind:value={username}
						aria-describedby="username-help username-error"
					/>
					<p id="username-help" class="muted small">
						Lettres sans accent, chiffres, point ou tiret. Exemple : {suggestUsername(
							info.firstName
						) || 'prenom'}.
					</p>
					<FieldError id="username-error" message={fields.username ?? usernameHint} />
				</div>
			{/if}
			<div>
				<label for="password">Mot de passe (8 caractères minimum)</label>
				<input
					id="password"
					type={showPassword ? 'text' : 'password'}
					autocomplete="new-password"
					minlength="8"
					required
					bind:value={password}
					aria-describedby="password-error"
				/>
				<FieldError id="password-error" message={fields.password} />
			</div>
			<div>
				<label for="password-confirm">Le même mot de passe, encore une fois</label>
				<input
					id="password-confirm"
					type={showPassword ? 'text' : 'password'}
					autocomplete="new-password"
					required
					bind:value={passwordConfirm}
					aria-describedby="confirm-error"
				/>
				<FieldError
					id="confirm-error"
					message={fields.passwordConfirm ??
						(passwordConfirm && passwordConfirm !== password
							? 'Les deux mots de passe ne sont pas identiques.'
							: null)}
				/>
			</div>
			<label class="inline">
				<input type="checkbox" bind:checked={showPassword} /> Afficher le mot de passe
			</label>
			<button
				class="btn big"
				type="submit"
				disabled={busy ||
					password.length < 8 ||
					password !== passwordConfirm ||
					(!info.hasAccount && (!username || usernameHint !== null))}
			>
				{busy ? 'Activation…' : info.hasAccount ? 'Changer mon mot de passe' : 'Créer mon compte'}
			</button>
			<button class="btn btn-secondary" type="button" onclick={() => (info = null)}>
				Changer de code
			</button>
		</form>
	{/if}
</main>

<style>
	.wrap {
		max-width: 28rem;
		margin: 1.5rem auto;
		padding: 0 calc(1rem + var(--safe-right)) calc(2rem + var(--safe-bottom))
			calc(1rem + var(--safe-left));
	}

	h1 {
		margin: 0;
	}

	.code-input {
		font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
		font-size: 1.6rem;
		letter-spacing: 0.15em;
		text-transform: uppercase;
		text-align: center;
	}

	.big {
		width: 100%;
		min-height: 56px;
		font-size: 1.15rem;
	}

	.big-id {
		margin: 0;
		font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
		font-size: 2rem;
		font-weight: 800;
		color: var(--color-primary-dark);
		overflow-wrap: anywhere;
	}

	p {
		margin: 0;
	}
</style>
