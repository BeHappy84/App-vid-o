<script lang="ts">
	// Carte « dernière séance » (idée 6, 21/12/2026) : en haut de la fiche patient, ce que le
	// patient a déclaré la dernière fois, lisible en quelques secondes au début de la séance au
	// cabinet. Elle reprend les valeurs saisies sans les interpréter (logique : last-session.ts).
	import { formatDateTime, formatRelativeDays } from '#lib/dates.ts';
	import type { LastSessionSummary } from '#lib/last-session.ts';

	let { summary, now = new Date() }: { summary: LastSessionSummary | null; now?: Date } = $props();
</script>

<section class="card last" aria-labelledby="last-session-title">
	<header class="row">
		<h2 id="last-session-title">Dernière séance</h2>
		{#if summary}
			<span class="when">
				{formatRelativeDays(summary.session.performed_at, now)}
				<span class="muted small">({formatDateTime(summary.session.performed_at)})</span>
			</span>
			<span class="spacer"></span>
			<a class="small" href="#history-title">Tout l'historique</a>
		{/if}
	</header>
	{#if !summary}
		<p class="empty">Aucune séance enregistrée pour l'instant.</p>
	{:else}
		{#if summary.otherProgramTitle}
			<p class="muted small">Séance du programme « {summary.otherProgramTitle} ».</p>
		{/if}
		<dl>
			{#each summary.lines as line (line.label)}
				<div class="line">
					<dt>{line.label}</dt>
					<dd>
						{line.value}
						{#if line.flag}
							<strong class="flag"><span aria-hidden="true">⚠️</span> {line.flag}</strong>
						{/if}
					</dd>
				</div>
			{/each}
		</dl>
	{/if}
</section>

<style>
	.last {
		margin-top: 1rem;
	}

	header {
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0.25rem 0.75rem;
	}

	h2 {
		margin: 0;
	}

	.when {
		font-weight: 600;
	}

	dl {
		display: grid;
		/* Deux colonnes sur tablette (intitulé | valeur), une seule sur téléphone. */
		grid-template-columns: minmax(0, 1fr);
		gap: 0.4rem;
		margin: 0.75rem 0 0;
	}

	.line {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 0 1rem;
		padding-top: 0.4rem;
		border-top: 1px solid var(--color-border);
	}

	@media (min-width: 36rem) {
		.line {
			grid-template-columns: 11rem minmax(0, 1fr);
		}
	}

	dt {
		color: var(--color-text-muted);
		font-size: 0.95rem;
	}

	dd {
		margin: 0;
		overflow-wrap: anywhere;
	}

	.flag {
		display: inline-block;
		margin-left: 0.25rem;
		color: var(--color-danger);
	}
</style>
