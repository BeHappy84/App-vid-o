<!--
	Rubrique « Tests » (D18) : fiches de référence pour l'examen et les révisions (testing
	musculaire des muscles clés, sensibilité, réflexes, mesures de suivi). Contenu statique
	(clinical-tests.ts), aucune donnée patient, aucune interprétation.
-->
<script lang="ts">
	import { radioGroup } from '#lib/radio-group.ts';
	import {
		CLINICAL_TESTS,
		filterTests,
		GRADING_LABELS,
		KIND_LABELS,
		MRC_SCALE,
		NINDS_SCALE,
		REGION_LABELS,
		resultStatus,
		ROOTS,
		rootsLabel,
		SENSORY_SCALE,
		sortTests,
		TEST_KINDS,
		TEST_REGIONS,
		TEST_SOURCES,
		type Grading,
		type Root,
		type TestKind,
		type TestRegion
	} from '#lib/clinical-tests.ts';

	let query = $state('');
	let kind = $state<TestKind | ''>('');
	let region = $state<TestRegion | ''>('');
	let root = $state<Root | ''>('');
	/** Mode révision : la racine reste cachée tant que la fiche n'est pas ouverte. */
	let quiz = $state(false);

	const all = sortTests(CLINICAL_TESTS);
	const results = $derived(filterTests(all, { query, kind, region, root }));

	const SCALES: Record<Grading, { grade: string; text: string }[]> = {
		mrc: MRC_SCALE,
		sensibilite: SENSORY_SCALE,
		ninds: NINDS_SCALE,
		valeur: []
	};

	function reset() {
		query = '';
		kind = '';
		region = '';
		root = '';
	}
</script>

<svelte:head><title>Tests — KinéSuivi</title></svelte:head>

<div class="stack">
	<h1>Tests</h1>
	<p class="notice">
		Fiches de référence pour l’examen et les révisions : comment faire le test et comment le coter.
		Elles ne concluent rien : l’interprétation reste la tienne. Contenu <strong>à valider</strong>,
		écrit d’après les sources citées sur chaque fiche.
	</p>

	<section class="card stack" aria-labelledby="scales-title">
		<h2 id="scales-title">Échelles de cotation</h2>
		{#each ['mrc', 'sensibilite', 'ninds'] as const as g (g)}
			<details>
				<summary>{GRADING_LABELS[g]}</summary>
				<dl class="scale">
					{#each SCALES[g] as s (s.grade)}
						<dt>{s.grade}</dt>
						<dd>{s.text}</dd>
					{/each}
				</dl>
			</details>
		{/each}
	</section>

	<section class="card stack" aria-labelledby="search-title">
		<h2 id="search-title">Chercher un test</h2>
		<label class="field">
			<span>Muscle, nerf, repère ou racine</span>
			<input type="search" bind:value={query} placeholder="ex. quadriceps, L5, radial" />
		</label>
		<div class="filters">
			<label class="field">
				<span>Type de test</span>
				<select bind:value={kind}>
					<option value="">Tous</option>
					{#each TEST_KINDS as k (k)}<option value={k}>{KIND_LABELS[k]}</option>{/each}
				</select>
			</label>
			<label class="field">
				<span>Région</span>
				<select bind:value={region}>
					<option value="">Toutes</option>
					{#each TEST_REGIONS as r (r)}<option value={r}>{REGION_LABELS[r]}</option>{/each}
				</select>
			</label>
		</div>
		<fieldset class="roots">
			<legend>Racine nerveuse</legend>
			<div class="root-list" role="radiogroup" aria-label="Racine nerveuse" use:radioGroup>
				{#each ['', ...ROOTS] as const as r (r)}
					<button
						type="button"
						role="radio"
						aria-checked={root === r}
						tabindex={root === r ? 0 : -1}
						class="chip"
						onclick={() => (root = r)}
					>
						{#if root === r}<span aria-hidden="true">✓ </span>{/if}{r || 'Toutes'}
					</button>
				{/each}
			</div>
		</fieldset>
		<label class="check">
			<input type="checkbox" bind:checked={quiz} />
			Mode révision : cacher la racine tant que la fiche est fermée
		</label>
		<div class="row">
			<p role="status" class="muted">{resultStatus(results.length, all.length)}</p>
			<button class="btn btn-secondary" type="button" onclick={reset}>Tout afficher</button>
		</div>
	</section>

	<ul class="tests">
		{#each results as t (t.id)}
			<li>
				<details class="card test">
					<summary>
						<span class="t-title">{t.title}</span>
						<span class="t-meta">
							{KIND_LABELS[t.kind]}{#if t.roots.length}{' · racine '}<span
									class="root"
									class:hidden-root={quiz}
								>
									{rootsLabel(t)}
								</span>{#if quiz}<span class="root-q">?</span>{/if}{/if}
						</span>
					</summary>
					<dl class="facts">
						{#if t.roots.length}
							<dt>Racine</dt>
							<dd>{rootsLabel(t)}</dd>
						{/if}
						{#if t.keywords.length}
							<dt>{t.kind === 'reflexe' ? 'Nerf' : 'Muscles et repères'}</dt>
							<dd>{t.keywords.join(', ')}</dd>
						{/if}
						<dt>Région</dt>
						<dd>{REGION_LABELS[t.region]}</dd>
						<dt>Position du patient</dt>
						<dd>{t.patientPosition}</dd>
						<dt>Kiné : position, prise, stabilisation</dt>
						<dd>{t.examiner}</dd>
						<dt>
							{t.kind === 'moteur'
								? 'Mouvement demandé'
								: t.kind === 'reflexe'
									? 'Percussion'
									: t.kind === 'sensibilite'
										? 'Stimulation'
										: 'Protocole'}
						</dt>
						<dd>{t.procedure}</dd>
						<dt>{t.kind === 'moteur' ? 'Résistance' : 'Réponse'}</dt>
						<dd>{t.response}</dd>
						<dt>Cotation</dt>
						<dd>
							{GRADING_LABELS[t.grading]}
							{#if SCALES[t.grading].length}
								<span class="muted">(détail en haut de page)</span>
							{/if}
						</dd>
						{#if t.notes}
							<dt>Remarques de la source</dt>
							<dd>{t.notes}</dd>
						{/if}
						<dt>Sources</dt>
						<dd>
							<ul class="sources">
								{#each t.sources as s (s)}<li>{TEST_SOURCES[s]}</li>{/each}
							</ul>
						</dd>
						<dt>Statut</dt>
						<dd>À valider</dd>
					</dl>
				</details>
			</li>
		{/each}
	</ul>
</div>

<style>
	h1,
	h2 {
		margin: 0;
	}

	.filters {
		display: grid;
		gap: 0.75rem;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
	}

	.roots {
		border: 0;
		padding: 0;
		margin: 0;
	}

	.roots legend {
		font-weight: 700;
		margin-bottom: 0.4rem;
	}

	.root-list {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}

	.chip {
		min-height: var(--tap-min);
		min-width: var(--tap-min);
		padding: 0 0.7rem;
		border: 2px solid var(--color-border);
		border-radius: var(--radius);
		background: var(--color-surface);
		color: var(--color-text);
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}

	.chip[aria-checked='true'] {
		border-color: var(--color-primary);
		background: var(--color-primary);
		color: var(--color-on-primary);
	}

	.check {
		display: flex;
		gap: 0.6rem;
		align-items: center;
		min-height: var(--tap-min);
	}

	.check input {
		width: 1.4rem;
		height: 1.4rem;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.75rem;
		align-items: center;
		justify-content: space-between;
	}

	.row p {
		margin: 0;
	}

	.tests {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.75rem;
	}

	summary {
		min-height: var(--tap-min);
		cursor: pointer;
		display: grid;
		gap: 0.15rem;
		padding-left: 1.4rem;
		position: relative;
	}

	/* Flèche visible : on voit que la fiche s'ouvre. */
	summary::before {
		content: '▸';
		position: absolute;
		left: 0;
		top: 0;
	}

	details[open] > summary::before {
		content: '▾';
	}

	.t-title {
		font-weight: 700;
		font-size: 1.1rem;
	}

	.t-meta {
		color: var(--color-text-muted);
	}

	.root {
		font-weight: 700;
		color: var(--color-text);
	}

	.hidden-root {
		display: none;
	}

	details[open] .hidden-root {
		display: inline;
	}

	details[open] .root-q {
		display: none;
	}

	.facts,
	.scale {
		margin: 0.75rem 0 0;
		display: grid;
		gap: 0.25rem 1rem;
	}

	.facts dt,
	.scale dt {
		font-weight: 700;
	}

	.facts dd,
	.scale dd {
		margin: 0 0 0.5rem;
	}

	.scale {
		grid-template-columns: 3rem minmax(0, 1fr);
	}

	@media (min-width: 48rem) {
		.facts {
			grid-template-columns: 14rem minmax(0, 1fr);
		}
	}

	.sources {
		margin: 0;
		padding-left: 1.1rem;
		overflow-wrap: anywhere;
	}
</style>
