<!--
	Rubrique « Étirements et souplesse » côté kiné (D17, demande de Nathan du 28/12/2026) :
	routines d'étirement par zone du corps et bibliothèque des fiches d'étirement rangées par zone.
	Le kiné choisit ; l'app ne propose rien selon un diagnostic. Le patient ne voit que les
	routines que son kiné lui rend disponibles (fiche patient, « Routines d'étirement »).
-->
<script lang="ts">
	import Badge from '#lib/components/Badge.svelte';
	import ExerciseThumb from '#lib/components/ExerciseThumb.svelte';
	import { EQUIPMENT_LABELS, EXERCISE_STATUS_LABELS, EXERCISE_TYPE_LABELS } from '#lib/labels.ts';
	import { STRETCH_ZONES, groupByZone, templateMinutes } from '#lib/stretch-routines.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	let zone = $state('');
	let withMobility = $state(false);
	const groups = $derived(groupByZone(data.exercises, { withMobility, zone }));
	const count = $derived(new Set(groups.flatMap((g) => g.exercises.map((e) => e.id))).size);
</script>

<svelte:head><title>Étirements et souplesse — KinéSuivi</title></svelte:head>

<div class="page-header">
	<h1>Étirements et souplesse</h1>
</div>

<p class="notice notice-info">
	<span aria-hidden="true">ℹ️</span> Des routines d'étirement par zone du corps et les fiches
	d'étirement de la bibliothèque, chacune avec ses sources. Tu rends une routine disponible à un
	patient depuis la routine ou depuis sa fiche : il ne voit que celles que tu lui ouvres. Contenu
	<strong>à valider</strong> (relecture de Nathan).
</p>

<section aria-labelledby="routines-title" class="stack">
	<h2 id="routines-title">Routines d'étirement ({data.routines.length})</h2>
	{#if data.routines.length === 0}
		<p class="empty">
			Aucune routine pour l'instant : elles arrivent avec la prochaine mise à jour du contenu.
		</p>
	{:else}
		<ul class="grid">
			{#each data.routines as t (t.id)}
				<li class="card stack">
					<a class="title-link" href="/kine/modeles/{t.id}"><strong>{t.title}</strong></a>
					<p class="small">{t.condition}</p>
					<p class="muted small">
						{t.items.length} exercices · environ {templateMinutes(t)} min · {t.sessions_per_week} fois
						par semaine
					</p>
					<p class="row">
						<Badge tone={t.status === 'valide' ? 'ok' : 'warn'}>
							{#if t.status === 'valide'}<span aria-hidden="true">✓</span> Validé{:else}À valider{/if}
						</Badge>
					</p>
				</li>
			{/each}
		</ul>
	{/if}
</section>

<section aria-labelledby="library-title" class="stack library">
	<h2 id="library-title">Fiches d'étirement par zone du corps</h2>
	<div class="card filters">
		<div>
			<label for="zone">Zone du corps</label>
			<select id="zone" bind:value={zone}>
				<option value="">Toutes les zones</option>
				{#each STRETCH_ZONES as z (z.id)}<option value={z.id}>{z.label}</option>{/each}
			</select>
		</div>
		<label class="check">
			<input type="checkbox" bind:checked={withMobility} />
			Montrer aussi la mobilité douce
		</label>
	</div>
	<p class="muted" aria-live="polite">{count} fiche(s)</p>

	{#if groups.length === 0}
		<p class="empty">Aucune fiche pour cette zone.</p>
	{/if}
	{#each groups as g (g.zone.id)}
		<section class="stack" aria-labelledby="zone-{g.zone.id}">
			<h3 id="zone-{g.zone.id}">{g.zone.label} ({g.exercises.length})</h3>
			<ul class="grid">
				{#each g.exercises as ex (ex.id)}
					<li class="card">
						<a class="ex-link" href="/kine/library/{ex.id}">
							<ExerciseThumb exercise={ex} size={64} />
							<span>
								<strong>{ex.title}</strong>
								<span class="muted small d-block">
									{EXERCISE_TYPE_LABELS[ex.type]} · niveau {ex.level}
									{#if ex.equipment.length && !ex.equipment.includes('aucun')}
										· {ex.equipment.map((e) => EQUIPMENT_LABELS[e]).join(', ')}
									{/if}
								</span>
							</span>
						</a>
						<p class="row">
							<Badge
								tone={ex.status === 'valide'
									? 'ok'
									: ex.status === 'a_valider'
										? 'warn'
										: 'neutral'}
							>
								{#if ex.status === 'valide'}<span aria-hidden="true">✓</span>{/if}
								{EXERCISE_STATUS_LABELS[ex.status]}
							</Badge>
							{#if ex.animation}<Badge tone="info">Animation 3D</Badge>{:else}<Badge tone="neutral">
									Sans animation
								</Badge>{/if}
						</p>
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</section>

<style>
	h2,
	h3,
	p {
		margin: 0;
	}

	.library {
		margin-top: 2rem;
	}

	.filters {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
		gap: 1rem;
		align-items: end;
	}

	.check {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		min-height: var(--tap-min);
	}

	.check input {
		width: 1.4rem;
		height: 1.4rem;
	}

	.grid {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 17rem), 1fr));
		gap: 1rem;
		list-style: none;
		margin: 0;
		padding: 0;
	}

	.grid li {
		padding: 1rem;
		display: grid;
		gap: 0.5rem;
		align-content: start;
	}

	.title-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		color: inherit;
	}

	.ex-link {
		display: flex;
		gap: 0.75rem;
		align-items: center;
		min-height: 44px;
		color: inherit;
		text-decoration: none;
	}

	.ex-link:hover strong {
		text-decoration: underline;
	}

	.d-block {
		display: block;
	}
</style>
