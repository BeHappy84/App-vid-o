<!--
	Choix d'un patient par recherche (demande de Nathan du 20/12/2026) : un champ de recherche
	(insensible aux accents et à la casse, patient-search.ts) et la liste des patients trouvés,
	chacun avec son lien d'action. Liens ordinaires : clavier (Tab, Entrée), doigt et lecteur
	d'écran sans rien de spécial ; le nombre de résultats est annoncé (zone « status »).
-->
<script lang="ts">
	import { searchPatients, searchStatus, type SearchablePatient } from '#lib/patient-search.ts';

	interface Props {
		patients: SearchablePatient[];
		/** Lien ouvert pour un patient (ex. brouillon de programme depuis un modèle). */
		hrefFor: (patient: SearchablePatient) => string;
		/** Texte du lien, lu avec le nom du patient (« Ouvrir le brouillon pour … »). */
		actionLabel: string;
		/** Patient déjà choisi (venu de sa fiche) : montré en premier. */
		selectedId?: string;
		/** Au-delà, on demande d'affiner (liste courte, lisible au téléphone). */
		maxShown?: number;
	}

	let { patients, hrefFor, actionLabel, selectedId = '', maxShown = 8 }: Props = $props();
	const uid = $props.id();
	let query = $state('');

	const found = $derived(searchPatients(patients, query));
	const ordered = $derived(
		selectedId && !query.trim()
			? [...found.filter((p) => p.id === selectedId), ...found.filter((p) => p.id !== selectedId)]
			: found
	);
	const shown = $derived(ordered.slice(0, maxShown));
	const status = $derived(searchStatus(found.length, patients.length, query));
</script>

<div class="picker stack">
	<div>
		<label for="patient-search-{uid}">Chercher un patient</label>
		<p id="patient-search-hint-{uid}" class="muted small hint">
			Nom, prénom, identifiant ou motif ; les accents ne comptent pas.
		</p>
		<input
			id="patient-search-{uid}"
			type="search"
			autocomplete="off"
			spellcheck="false"
			enterkeyhint="search"
			aria-describedby="patient-search-hint-{uid} patient-search-status-{uid}"
			bind:value={query}
		/>
	</div>
	<p id="patient-search-status-{uid}" class="small" role="status">{status}</p>
	{#if shown.length > 0}
		<ul class="results">
			{#each shown as p (p.id)}
				<li>
					<a class="result" href={hrefFor(p)}>
						<span>
							<strong>{p.last_name} {p.first_name}</strong>
							{#if p.id === selectedId}<span class="muted small"> (venu de sa fiche)</span>{/if}
							{#if p.reason}<span class="muted small reason">{p.reason}</span>{/if}
						</span>
						<span class="action">
							{actionLabel}<span class="sr-only"> pour {p.first_name} {p.last_name}</span>
							<span aria-hidden="true"> →</span>
						</span>
					</a>
				</li>
			{/each}
		</ul>
		{#if found.length > shown.length}
			<p class="muted small">
				{found.length - shown.length} autre{found.length - shown.length > 1 ? 's' : ''} : affine ta recherche.
			</p>
		{/if}
	{/if}
</div>

<style>
	.hint,
	.picker p {
		margin: 0;
	}

	.results {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.5rem;
	}

	.result {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.25rem 0.75rem;
		min-height: var(--tap-min);
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--color-border);
		border-radius: var(--radius);
		background: var(--color-surface-alt);
		color: var(--color-text);
		text-decoration: none;
	}

	.result:hover {
		border-color: var(--color-primary);
	}

	.reason {
		display: block;
		overflow-wrap: anywhere;
	}

	/* Action soulignée : le lien ne se reconnaît pas qu'à sa couleur. */
	.action {
		color: var(--color-primary-dark);
		font-weight: 600;
		text-decoration: underline;
	}
</style>
