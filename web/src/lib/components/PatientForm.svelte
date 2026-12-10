<!-- Formulaire de création / modification d'une fiche patient. -->
<script lang="ts" module>
	import type { Patient } from '#lib/types.ts';

	export type PatientInput = Pick<Patient, 'first_name' | 'last_name' | 'birth_year' | 'reason'>;
</script>

<script lang="ts">
	import FieldError from './FieldError.svelte';
	import FormNotice from './FormNotice.svelte';
	import { toFormError, type FormError } from '#lib/errors.ts';

	let {
		initial,
		submitLabel,
		onsubmit,
		cancelHref
	}: {
		initial?: Partial<PatientInput>;
		submitLabel: string;
		onsubmit: (input: PatientInput) => Promise<void>;
		cancelHref: string;
	} = $props();

	// Valeurs initiales copiées une fois : le formulaire garde ensuite ses propres valeurs.
	const start = (() => ({ ...initial }))();
	let firstName = $state(start.first_name ?? '');
	let lastName = $state(start.last_name ?? '');
	let birthYear = $state<number | null>(start.birth_year || null);
	let reason = $state(start.reason ?? '');
	let busy = $state(false);
	let error = $state<FormError | null>(null);

	async function submit(event: SubmitEvent) {
		event.preventDefault();
		busy = true;
		error = null;
		try {
			await onsubmit({
				first_name: firstName.trim(),
				last_name: lastName.trim(),
				birth_year: birthYear ?? 0,
				reason: reason.trim()
			});
		} catch (err) {
			error = toFormError(err);
		} finally {
			busy = false;
		}
	}
</script>

<form class="card stack" onsubmit={submit} novalidate>
	<p class="notice notice-warn">
		<span aria-hidden="true">⚠️</span> Prototype : n'entre que des
		<strong>données inventées</strong>, jamais celles d'un vrai patient.
	</p>
	<FormNotice message={error?.message} />

	<div class="form-grid">
		<div>
			<label for="first_name">Prénom (fictif)</label>
			<input
				id="first_name"
				required
				maxlength="100"
				bind:value={firstName}
				aria-invalid={!!error?.fields.first_name}
				aria-describedby="first_name-error"
			/>
			<FieldError id="first_name-error" message={error?.fields.first_name} />
		</div>
		<div>
			<label for="last_name">Nom (fictif)</label>
			<input
				id="last_name"
				required
				maxlength="100"
				bind:value={lastName}
				aria-invalid={!!error?.fields.last_name}
				aria-describedby="last_name-error"
			/>
			<FieldError id="last_name-error" message={error?.fields.last_name} />
		</div>
		<div>
			<label for="birth_year">Année de naissance <span class="muted">(facultatif)</span></label>
			<input
				id="birth_year"
				type="number"
				inputmode="numeric"
				min="1900"
				max="2100"
				bind:value={birthYear}
				aria-invalid={!!error?.fields.birth_year}
				aria-describedby="birth_year-error"
			/>
			<FieldError id="birth_year-error" message={error?.fields.birth_year} />
		</div>
	</div>

	<div>
		<label for="reason">Motif de prise en charge</label>
		<input
			id="reason"
			maxlength="300"
			placeholder="ex. Rééducation genou après PTG"
			bind:value={reason}
			aria-invalid={!!error?.fields.reason}
			aria-describedby="reason-error"
		/>
		<FieldError id="reason-error" message={error?.fields.reason} />
	</div>

	<div class="form-actions">
		<button class="btn" type="submit" disabled={busy || !firstName.trim() || !lastName.trim()}>
			{busy ? 'Enregistrement…' : submitLabel}
		</button>
		<a class="btn btn-secondary" href={cancelHref}>Annuler</a>
	</div>
</form>
