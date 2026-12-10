<!--
	Compte du patient : soit déjà activé, soit code d'invitation à lui donner.
	Le code est généré par le serveur (8 caractères sans ambiguïté), valable 7 jours.
-->
<script lang="ts">
	import FormNotice from './FormNotice.svelte';
	import Badge from './Badge.svelte';
	import { formatDateTime, toPbDate } from '#lib/dates.ts';
	import { toFormError } from '#lib/errors.ts';
	import {
		formatCode,
		invitationExpiry,
		invitationState,
		INVITATION_VALIDITY_DAYS
	} from '#lib/invitations.ts';
	import { pb } from '#lib/pocketbase.ts';
	import type { Invitation, Patient } from '#lib/types.ts';

	let {
		patient,
		invitations,
		onchange
	}: { patient: Patient; invitations: Invitation[]; onchange: () => unknown } = $props();

	let busy = $state(false);
	let error = $state<string | null>(null);

	const pending = $derived(invitations.filter((i) => invitationState(i) === 'pending'));

	async function act(action: () => Promise<unknown>) {
		busy = true;
		error = null;
		try {
			await action();
			await onchange();
		} catch (err) {
			error = toFormError(err).message;
		} finally {
			busy = false;
		}
	}

	const create = () =>
		act(() =>
			pb.collection('invitations').create({
				patient: patient.id,
				expires_at: toPbDate(invitationExpiry())
			})
		);

	const remove = (inv: Invitation) => {
		if (confirm('Supprimer ce code ? Le patient ne pourra plus l’utiliser.')) {
			act(() => pb.collection('invitations').delete(inv.id));
		}
	};
</script>

<section class="card" aria-labelledby="account-title">
	<h2 id="account-title">Compte patient</h2>
	<FormNotice message={error} />

	{#if patient.user}
		<p><Badge tone="ok"><span aria-hidden="true">✓</span> Compte activé</Badge></p>
		<p class="muted small">Le patient se connecte avec son e-mail et son mot de passe.</p>
	{:else if pending.length > 0}
		{#each pending as inv (inv.id)}
			<p class="muted small">Code à donner au patient :</p>
			<p class="code" aria-label="Code d'invitation {inv.code.split('').join(' ')}">
				{formatCode(inv.code)}
			</p>
			<p class="muted small">Valable jusqu'au {formatDateTime(inv.expires_at)}.</p>
			<button
				class="btn btn-danger btn-small"
				type="button"
				disabled={busy}
				onclick={() => remove(inv)}
			>
				Supprimer ce code
			</button>
		{/each}
	{:else}
		<p class="muted small">
			Pas encore de compte. Crée un code d'invitation (valable {INVITATION_VALIDITY_DAYS} jours) : le
			patient le saisira à sa première connexion et choisira son mot de passe. Aucun e-mail n'est nécessaire.
		</p>
		<button class="btn" type="button" disabled={busy} onclick={create}>
			{busy ? 'Création…' : 'Créer une invitation'}
		</button>
	{/if}
</section>

<style>
	h2 {
		margin: 0 0 0.75rem;
	}

	/* Code affiché en grand pour être lu ou dicté au patient. */
	.code {
		margin: 0.25rem 0;
		font-family: ui-monospace, 'Cascadia Mono', Consolas, monospace;
		font-size: clamp(1.8rem, 5vw, 2.4rem);
		font-weight: 800;
		letter-spacing: 0.12em;
		color: var(--color-primary-dark);
		user-select: all;
	}
</style>
